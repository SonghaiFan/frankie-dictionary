import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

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
  [/Invalid login credentials/, "邮箱或密码不正确。"],
  [/Email not confirmed/, "邮箱尚未确认，请先点击确认邮件中的链接。"],
  [/User already registered/, "这个邮箱已注册，请直接登录。"],
  [/Password should be at least/, "密码至少需要 6 位。"],
];

export const describeError = (error) => {
  const message = error?.message || String(error || "");
  const match = ERROR_MESSAGES.find(([pattern]) => pattern.test(message));
  return match ? match[1] : message || "操作失败，请稍后再试。";
};

export default function useCommunity() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [published, setPublished] = useState([]);
  const [mine, setMine] = useState([]);
  const [queue, setQueue] = useState([]);
  const [ready, setReady] = useState(!supabase);
  const [recovering, setRecovering] = useState(false);
  const [publishedLoaded, setPublishedLoaded] = useState(false);

  const userId = session?.user?.id ?? null;

  const loadPublished = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from("entries")
      .select(ENTRY_FIELDS)
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(500);
    if (!error) setPublished(data);
    setPublishedLoaded(true);
  }, []);

  const loadMine = useCallback(async () => {
    if (!supabase || !userId) return setMine([]);
    const { data, error } = await supabase
      .from("entries")
      .select(ENTRY_FIELDS)
      .eq("owner_id", userId)
      .order("updated_at", { ascending: false });
    if (!error) setMine(data);
  }, [userId]);

  const loadQueue = useCallback(async () => {
    if (!supabase || !isAdmin) return setQueue([]);
    const { data, error } = await supabase
      .from("entries")
      .select(`${ENTRY_FIELDS}, owner:profiles!entries_owner_id_fkey(display_name)`)
      .eq("status", "pending_review")
      .order("submitted_at", { ascending: true });
    if (!error) setQueue(data);
  }, [isAdmin]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      // A password-reset link signs the user in; ask for the new password.
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
    });
    loadPublished();
    return () => data.subscription.unsubscribe();
  }, [loadPublished]);

  useEffect(() => {
    if (!supabase || !userId) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }
    supabase
      .from("profiles")
      .select("id, display_name")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => setProfile(data));
    supabase.rpc("is_current_user_admin").then(({ data }) => setIsAdmin(data === true));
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

  const run = async (operation) => {
    const { error } = await operation;
    if (error) throw new Error(describeError(error));
    await refresh();
  };

  const redirectTo = () =>
    typeof window === "undefined" ? undefined : window.location.origin + window.location.pathname;

  return {
    enabled: Boolean(supabase),
    ready,
    recovering,
    publishedLoaded,
    session,
    user: session?.user ?? null,
    profile,
    isAdmin,
    published,
    mine,
    queue,
    refresh,

    signIn: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(describeError(error));
    },
    signUp: async (email, password, displayName) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName }, emailRedirectTo: redirectTo() },
      });
      if (error) throw new Error(describeError(error));
      return { needsConfirmation: !data.session };
    },
    resetPassword: async (email) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: redirectTo(),
      });
      if (error) throw new Error(describeError(error));
    },
    updatePassword: async (password) => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw new Error(describeError(error));
      setRecovering(false);
    },
    signOut: () => supabase.auth.signOut(),
    updateDisplayName: async (displayName) => {
      await run(
        supabase.from("profiles").update({ display_name: displayName }).eq("id", userId)
      );
      setProfile((current) => ({ ...current, display_name: displayName }));
    },

    submit: (fields) => run(supabase.from("entries").insert(fields)),
    // Saving an edit always sends the entry back to review.
    resubmit: (id, fields) =>
      run(
        supabase
          .from("entries")
          .update({ ...fields, status: "pending_review" })
          .eq("id", id)
      ),
    withdraw: (id) =>
      run(supabase.from("entries").update({ status: "withdrawn" }).eq("id", id)),
    remove: (id) => run(supabase.from("entries").delete().eq("id", id)),
    review: (id, decision, reason) =>
      run(supabase.rpc("review_entry", { entry_id: id, decision, reason: reason || null })),
  };
}
