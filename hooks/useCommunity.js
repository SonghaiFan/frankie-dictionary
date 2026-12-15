import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { describeFrankieAuthError } from "@frankie/auth";
import { useFrankieAuth } from "@frankie/auth/react";
import { dictionaryDb, isCommunityEnabled, isFrankieOneMode, supabase } from "@/lib/supabase";

const BASE_ENTRY_FIELDS =
  "id, owner_id, term, term_en, definition, definition_en, attribution, status, rejection_reason, submitted_at, reviewed_at, published_at, updated_at";
const ENTRY_FIELDS_WITH_SOURCE = `${BASE_ENTRY_FIELDS}, source`;

const LOCAL_DRAFTS_PREFIX = "blueDictionary_userDrafts_";

// Community entries use the same field names as the built-in word list so the
// search, card and share code can treat both alike.
export const toWord = (entry) => ({
  key: `c:${entry.id}`,
  id: entry.id,
  community: entry.status === "published",
  draftPreview: entry.status !== "published",
  中文: entry.term,
  英文: entry.term_en || "",
  释义: entry.definition,
  英文释义: entry.definition_en || "",
  出处: entry.attribution,
});

const ERROR_MESSAGES = [
  [/entries_one_pending_term_per_owner/, "这个词你已有一条待审投稿，可在「设置 → 我制作的词条」里修改。"],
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

function isMissingSourceColumnError(error) {
  if (!error) return false;
  const code = String(error.code || "");
  const message = String(error.message || "");
  return code === "42703" || code === "PGRST204" || /column.*source|source.*schema cache/i.test(message);
}

function isDraftUnsupportedError(error) {
  if (!error) return false;
  const code = String(error.code || "");
  const message = String(error.message || "");
  return (
    code === "22P02" ||
    code === "42501" ||
    /invalid input value for enum.*draft|row-level security|permission denied|column.*status/i.test(message)
  );
}

function sanitizeFields(fields) {
  return {
    term: String(fields.term || "").trim(),
    term_en: String(fields.term_en || "").trim(),
    definition: String(fields.definition || "").trim(),
    definition_en: String(fields.definition_en || "").trim(),
    attribution: String(fields.attribution || "").trim(),
  };
}

function readLocalDrafts(userId) {
  if (typeof window === "undefined" || !userId) return [];
  try {
    const raw = window.localStorage.getItem(`${LOCAL_DRAFTS_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalDrafts(userId, drafts) {
  if (typeof window === "undefined" || !userId) return;
  try {
    window.localStorage.setItem(`${LOCAL_DRAFTS_PREFIX}${userId}`, JSON.stringify(drafts));
  } catch {
    // Ignore storage quota errors.
  }
}

function createLocalId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `local:${crypto.randomUUID()}`;
  }
  return `local:${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function attachOwners(entries) {
  if (!supabase || !entries?.length) return entries || [];
  const ownerIds = [...new Set(entries.map((entry) => entry.owner_id).filter(Boolean))];
  if (ownerIds.length === 0) return entries;

  const batches = [];
  for (let index = 0; index < ownerIds.length; index += 100) {
    batches.push(
      supabase.from("profiles").select("id, display_name").in("id", ownerIds.slice(index, index + 100))
    );
  }
  const profiles = await Promise.all(batches);
  const owners = new Map(profiles.flatMap(({ data }) => (data ?? []).map((owner) => [owner.id, owner])));
  return entries.map((entry) => ({ ...entry, owner: owners.get(entry.owner_id) }));
}

export default function useCommunity() {
  const auth = useFrankieAuth();
  const { isPasswordRecovery: recovering, signOut } = auth;
  const userId = recovering ? null : auth.user?.id ?? null;
  const [legacyAccount, setLegacyAccount] = useState(null);
  const activeLegacyAccount = legacyAccount?.userId === userId ? legacyAccount : null;
  const profile = isFrankieOneMode ? auth.profile : activeLegacyAccount?.profile ?? null;
  const isAdmin = Boolean(
    userId &&
      (isFrankieOneMode ? auth.hasAppRole("dictionary", "admin") : activeLegacyAccount?.isAdmin)
  );

  const [published, setPublished] = useState([]);
  const [mine, setMine] = useState(null);
  const [localDrafts, setLocalDrafts] = useState([]);
  const [queue, setQueue] = useState(null);
  const [adminRejected, setAdminRejected] = useState(null);
  const [publishedLoaded, setPublishedLoaded] = useState(false);

  const supportsSourceRef = useRef(true);
  const publishedRequest = useRef(0);
  const mineRequest = useRef(0);
  const queueRequest = useRef(0);

  const selectEntries = useCallback(async (buildQuery) => {
    if (!dictionaryDb) return { data: null, error: null };
    const fields = supportsSourceRef.current ? ENTRY_FIELDS_WITH_SOURCE : BASE_ENTRY_FIELDS;
    const first = await buildQuery(dictionaryDb.from("entries").select(fields));
    if (first.error && supportsSourceRef.current && isMissingSourceColumnError(first.error)) {
      supportsSourceRef.current = false;
      return buildQuery(dictionaryDb.from("entries").select(BASE_ENTRY_FIELDS));
    }
    return first;
  }, []);

  useEffect(() => {
    setLocalDrafts(readLocalDrafts(userId));
  }, [userId]);

  const loadPublished = useCallback(async () => {
    if (!dictionaryDb) return;
    const request = ++publishedRequest.current;
    const { data, error } = await selectEntries((q) =>
      q.eq("status", "published").order("published_at", { ascending: false }).limit(500)
    );
    if (request !== publishedRequest.current) return;
    if (!error) setPublished(data ?? []);
    setPublishedLoaded(true);
  }, [selectEntries]);

  const loadMine = useCallback(async () => {
    const request = ++mineRequest.current;
    if (!dictionaryDb || !userId) return setMine(null);
    const { data, error } = await selectEntries((q) =>
      q.eq("owner_id", userId).order("updated_at", { ascending: false })
    );
    if (!error && request === mineRequest.current) setMine({ userId, entries: data ?? [] });
  }, [selectEntries, userId]);

  const loadQueue = useCallback(async () => {
    const request = ++queueRequest.current;
    if (!dictionaryDb || !isAdmin) {
      setQueue(null);
      setAdminRejected(null);
      return;
    }

    const [pendingResult, rejectedResult] = await Promise.all([
      selectEntries((q) =>
        q.eq("status", "pending_review").order("submitted_at", { ascending: true })
      ),
      selectEntries((q) =>
        q.eq("status", "rejected").order("reviewed_at", { ascending: false }).limit(100)
      ),
    ]);

    if (request !== queueRequest.current) return;

    if (!pendingResult.error) {
      const withOwners = await attachOwners(pendingResult.data ?? []);
      if (request !== queueRequest.current) return;
      setQueue({ userId, entries: withOwners });
    }

    if (!rejectedResult.error) {
      const withOwners = await attachOwners(rejectedResult.data ?? []);
      if (request !== queueRequest.current) return;
      setAdminRejected({ userId, entries: withOwners });
    }
  }, [isAdmin, selectEntries, userId]);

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
      if (!cancelled) {
        setLegacyAccount({ userId, profile: profileResult.data, isAdmin: roleResult.data === true });
      }
    });
    return () => {
      cancelled = true;
    };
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

  const insertEntryWithFallback = async (payload) => {
    const withSource = supportsSourceRef.current ? payload : (() => {
      const { source: _ignored, ...rest } = payload;
      return rest;
    })();
    const first = await dictionaryDb.from("entries").insert(withSource);
    if (first.error && supportsSourceRef.current && isMissingSourceColumnError(first.error)) {
      supportsSourceRef.current = false;
      const { source: _ignored, ...rest } = payload;
      return dictionaryDb.from("entries").insert(rest);
    }
    return first;
  };

  const run = async (operation) => {
    const { error } = await operation;
    if (error) throw new Error(describeError(error));
    await refresh();
  };

  const mergedMine = useMemo(() => {
    const remote = mine?.userId === userId ? mine.entries : [];
    const local = userId ? localDrafts : [];
    return [...local, ...remote].sort((a, b) => {
      const aTime = new Date(a.updated_at || a.created_at || 0).getTime();
      const bTime = new Date(b.updated_at || b.created_at || 0).getTime();
      return bTime - aTime;
    });
  }, [mine, userId, localDrafts]);

  const saveDraft = async (fields, { source = "manual" } = {}) => {
    if (!userId) throw new Error("请先登录后再保存词条。");
    const clean = sanitizeFields(fields);
    if (!clean.term || !clean.definition || !clean.attribution) {
      throw new Error("请填写完整的词语、释义与署名。");
    }

    if (dictionaryDb) {
      const result = await insertEntryWithFallback({
        ...clean,
        status: "draft",
        source,
      });
      if (!result.error) {
        await refresh();
        return { storage: "remote" };
      }
      if (!isDraftUnsupportedError(result.error)) {
        throw new Error(describeError(result.error));
      }
    }

    // Graceful fallback when the DB migration adding 'draft' has not been applied yet.
    const now = new Date().toISOString();
    const draftEntry = {
      id: createLocalId(),
      owner_id: userId,
      ...clean,
      source,
      status: "draft",
      rejection_reason: null,
      submitted_at: null,
      reviewed_at: null,
      published_at: null,
      created_at: now,
      updated_at: now,
      local_only: true,
    };
    const nextDrafts = [draftEntry, ...readLocalDrafts(userId)];
    writeLocalDrafts(userId, nextDrafts);
    setLocalDrafts(nextDrafts);
    return { storage: "local" };
  };

  const updateDraft = async (entry, fields) => {
    const clean = sanitizeFields(fields);
    if (!clean.term || !clean.definition || !clean.attribution) {
      throw new Error("请填写完整的词语、释义与署名。");
    }

    if (entry.local_only || String(entry.id).startsWith("local:")) {
      const now = new Date().toISOString();
      const nextDrafts = readLocalDrafts(userId).map((item) =>
        item.id === entry.id ? { ...item, ...clean, updated_at: now } : item
      );
      writeLocalDrafts(userId, nextDrafts);
      setLocalDrafts(nextDrafts);
      return;
    }

    await run(
      dictionaryDb
        .from("entries")
        .update({ ...clean, status: "draft" })
        .eq("id", entry.id)
    );
  };

  const submit = async (fields, { source = "manual" } = {}) => {
    const clean = sanitizeFields(fields);
    const { error } = await insertEntryWithFallback({
      ...clean,
      source,
    });
    if (error) throw new Error(describeError(error));
    await refresh();
  };

  const publishEntry = async (entry, overrideFields = null) => {
    if (!entry) return;
    const fields = overrideFields ? sanitizeFields(overrideFields) : sanitizeFields(entry);

    if (entry.local_only || String(entry.id).startsWith("local:")) {
      const { error } = await insertEntryWithFallback({
        ...fields,
        source: entry.source || "manual",
      });
      if (error) throw new Error(describeError(error));
      const remaining = readLocalDrafts(userId).filter((item) => item.id !== entry.id);
      writeLocalDrafts(userId, remaining);
      setLocalDrafts(remaining);
      await refresh();
      return;
    }

    await run(
      dictionaryDb
        .from("entries")
        .update({ ...fields, status: "pending_review" })
        .eq("id", entry.id)
    );
  };

  const remove = async (id) => {
    if (String(id).startsWith("local:")) {
      const remaining = readLocalDrafts(userId).filter((item) => item.id !== id);
      writeLocalDrafts(userId, remaining);
      setLocalDrafts(remaining);
      return;
    }
    await run(dictionaryDb.from("entries").delete().eq("id", id));
  };

  const review = async (id, decision, reason) => {
    const trimmedReason = typeof reason === "string" ? reason.trim() : "";
    const first = await dictionaryDb.rpc("review_entry", {
      entry_id: id,
      decision,
      reason: trimmedReason || null,
    });

    // If the database still runs the pre-migration RPC that mandates a rejection reason,
    // gracefully provide a default note when the admin leaves the optional note blank.
    if (
      first.error &&
      decision === "reject" &&
      !trimmedReason &&
      /reason is required/i.test(first.error.message || "")
    ) {
      const retry = await dictionaryDb.rpc("review_entry", {
        entry_id: id,
        decision,
        reason: "暂未通过审核",
      });
      if (retry.error) throw new Error(describeError(retry.error));
      await refresh();
      return;
    }

    if (first.error) throw new Error(describeError(first.error));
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
    mine: mergedMine,
    queue: isAdmin && queue?.userId === userId ? queue.entries : [],
    adminRejected: isAdmin && adminRejected?.userId === userId ? adminRejected.entries : [],
    refresh,

    signIn: auth.signInWithPassword,
    signUp: (email, password, displayName) =>
      auth.signUpWithPassword(email, password, { displayName }),
    resetPassword: auth.requestPasswordReset,
    updatePassword: async (password) => {
      await auth.updatePassword(password);
      auth.finishPasswordRecovery();
    },
    cancelPasswordRecovery,
    signOut,
    deleteAccount: isFrankieOneMode
      ? async () => {
          await auth.deleteAccount();
          await loadPublished();
        }
      : undefined,
    updateDisplayName: async (displayName) => {
      const name = displayName.trim();
      if (!name) throw new Error("昵称不能为空。");
      if (isFrankieOneMode) {
        await auth.updateProfile({ displayName: name });
      } else {
        const { data, error } = await supabase
          .from("profiles")
          .update({ display_name: name })
          .eq("id", userId)
          .select("id, display_name")
          .single();
        if (error) throw new Error(describeError(error));
        setLegacyAccount((current) =>
          current?.userId === userId ? { ...current, profile: data } : current
        );
      }
      await loadQueue();
    },

    saveDraft,
    updateDraft,
    submit,
    publishEntry,
    // Saving an edit on a submitted/published entry sends it back to review.
    resubmit: (id, fields) =>
      run(
        dictionaryDb
          .from("entries")
          .update({ ...fields, status: "pending_review" })
          .eq("id", id)
      ),
    withdraw: (id) =>
      run(dictionaryDb.from("entries").update({ status: "withdrawn" }).eq("id", id)),
    remove,
    review,
  };
}
