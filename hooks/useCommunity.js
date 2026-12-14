import { useCallback, useEffect, useRef, useState } from "react";
import { describeFrankieAuthError } from "@frankie/auth";
import { useFrankieAuth } from "@frankie/auth/react";
import { dictionaryDb, isCommunityEnabled, isFrankieOneMode, supabase } from "@/lib/supabase";

const ENTRY_FIELDS =
  "id, owner_id, term, term_en, definition, definition_en, attribution, status, rejection_reason, submitted_at, reviewed_at, published_at, updated_at";

// Community entries use the same field names as the built-in word list so the
// search, card and share code can treat both alike.
export const toWord = (entry) => ({
  key: `c:${entry.id}`,
  id: entry.id,
  community: true,
  中文: entry.term,
  英文: entry.term_en,
  释义: entry.definition,
  英文释义: entry.definition_en,
  出处: entry.attribution,
});

const ERROR_MESSAGES = [
  [/entries_one_pending_term_per_owner/, "这个词你已有一条待审投稿，可在「我的投稿」里修改。"],
  [/entries_unique_published_interpretation/, "这条释义已经在社区公开，不能重复发布。"],
  [/20 entries awaiting review/, "你已有 20 条待审投稿，请等待审核后再提交。"],
  [/no longer awaiting review/, "这条投稿的状态已变化，请刷新后再试。"],
  [/reason is required/, "退回时需要填写原因。"],
  [/Only administrators/, "只有审核员可以执行此操作。"],
  [/row-level security|permission denied/, "没有权限执行此操作。"],
];

export const describeError = (error) => {
  const message = error?.message || String(error || "");
  const match = ERROR_MESSAGES.find(([pattern]) => pattern.test(message));
  return match ? match[1] : describeFrankieAuthError(error, "zh");
};

export default function useCommunity() {
  const auth = useFrankieAuth();
  const { isPasswordRecovery: recovering, signOut } = auth;
  const userId = recovering ? null : auth.user?.id ?? null;
  const [legacyAccount, setLegacyAccount] = useState(null);
  const activeLegacyAccount = legacyAccount?.userId === userId ? legacyAccount : null;
  const profile = isFrankieOneMode ? auth.profile : activeLegacyAccount?.profile ?? null;
  const isAdmin = Boolean(userId && (isFrankieOneMode
    ? auth.hasAppRole("dictionary", "admin")
    : activeLegacyAccount?.isAdmin));

  const [published, setPublished] = useState([]);
  const [mine, setMine] = useState(null);
  const [queue, setQueue] = useState(null);
  const [publishedLoaded, setPublishedLoaded] = useState(false);
  const publishedRequest = useRef(0);
  const mineRequest = useRef(0);
  const queueRequest = useRef(0);

  const loadPublished = useCallback(async () => {
    if (!dictionaryDb) return;
    const request = ++publishedRequest.current;
    const { data, error } = await dictionaryDb
      .from("entries")
      .select(ENTRY_FIELDS)
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(500);
    if (request !== publishedRequest.current) return;
    if (!error) setPublished(data);
    setPublishedLoaded(true);
  }, []);

  const loadMine = useCallback(async () => {
    const request = ++mineRequest.current;
    if (!dictionaryDb || !userId) return setMine(null);
    const { data, error } = await dictionaryDb
      .from("entries")
      .select(ENTRY_FIELDS)
      .eq("owner_id", userId)
      .order("updated_at", { ascending: false });
    if (!error && request === mineRequest.current) setMine({ userId, entries: data });
  }, [userId]);

  const loadQueue = useCallback(async () => {
    const request = ++queueRequest.current;
    if (!dictionaryDb || !isAdmin) return setQueue(null);
    const { data, error } = await dictionaryDb
      .from("entries")
      .select(ENTRY_FIELDS)
      .eq("status", "pending_review")
      .order("submitted_at", { ascending: true });
    if (error || request !== queueRequest.current) return;

    // Fetch public profiles separately so neither schema relies on a PostgREST
    // relationship hint. Keep each URL short for larger review queues.
    const ownerIds = [...new Set(data.map((entry) => entry.owner_id))];
    const batches = [];
    for (let index = 0; index < ownerIds.length; index += 100) {
      batches.push(supabase.from("profiles").select("id, display_name").in("id", ownerIds.slice(index, index + 100)));
    }
    const profiles = await Promise.all(batches);
    if (request !== queueRequest.current) return;
    const owners = new Map(profiles.flatMap(({ data }) => (data ?? []).map((owner) => [owner.id, owner])));
    setQueue({ userId, entries: data.map((entry) => ({ ...entry, owner: owners.get(entry.owner_id) })) });
  }, [isAdmin, userId]);

  useEffect(() => {
    loadPublished();
  }, [loadPublished]);

  useEffect(() => {
    if (isFrankieOneMode || !supabase || !userId) {
      setLegacyAccount(null);
      return;
    }
    let cancelled = false;
    Promise.all([
      supabase.from("profiles").select("id, display_name").eq("id", userId).maybeSingle(),
      supabase.rpc("is_current_user_admin"),
    ]).then(([profileResult, roleResult]) => {
      if (!cancelled) setLegacyAccount({ userId, profile: profileResult.data, isAdmin: roleResult.data === true });
    });
    return () => { cancelled = true; };
  }, [userId]);

  useEffect(() => {
    loadMine();
  }, [loadMine]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const refresh = useCallback(
    () => Promise.all([loadPublished(), loadMine(), loadQueue()]),
    [loadPublished, loadMine, loadQueue]
  );

  const cancelPasswordRecovery = useCallback(() => signOut({ scope: "local" }), [signOut]);

  const run = async (operation) => {
    const { error } = await operation;
    if (error) throw new Error(describeError(error));
    await refresh();
  };

  return {
    enabled: isCommunityEnabled,
    isFrankieOneMode,
    ready: auth.status !== "loading",
    authWorking: auth.isWorking,
    recovering,
    publishedLoaded,
    session: auth.session,
    user: auth.user,
    profile,
    isAdmin,
    published,
    mine: mine?.userId === userId ? mine.entries : [],
    queue: isAdmin && queue?.userId === userId ? queue.entries : [],
    refresh,

    signIn: auth.signInWithPassword,
    signUp: (email, password, displayName) => auth.signUpWithPassword(email, password, { displayName }),
    resetPassword: auth.requestPasswordReset,
    updatePassword: async (password) => {
      await auth.updatePassword(password);
      auth.finishPasswordRecovery();
    },
    cancelPasswordRecovery,
    signOut,
    deleteAccount: isFrankieOneMode ? async () => {
      await auth.deleteAccount();
      await loadPublished();
    } : undefined,
    updateDisplayName: async (displayName) => {
      const name = displayName.trim();
      if (!name) throw new Error("昵称不能为空。");
      if (isFrankieOneMode) {
        await auth.updateProfile({ displayName: name });
      } else {
        const { data, error } = await supabase.from("profiles")
          .update({ display_name: name }).eq("id", userId).select("id, display_name").single();
        if (error) throw new Error(describeError(error));
        setLegacyAccount((current) => current?.userId === userId ? { ...current, profile: data } : current);
      }
      await loadQueue();
    },

    submit: (fields) => run(dictionaryDb.from("entries").insert(fields)),
    // Saving an edit always sends the entry back to review.
    resubmit: (id, fields) =>
      run(
        dictionaryDb
          .from("entries")
          .update({ ...fields, status: "pending_review" })
          .eq("id", id)
      ),
    withdraw: (id) =>
      run(dictionaryDb.from("entries").update({ status: "withdrawn" }).eq("id", id)),
    remove: (id) => run(dictionaryDb.from("entries").delete().eq("id", id)),
    review: (id, decision, reason) =>
      run(dictionaryDb.rpc("review_entry", { entry_id: id, decision, reason: reason || null })),
  };
}
