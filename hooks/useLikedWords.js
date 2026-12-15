import { useCallback, useEffect, useRef, useState } from "react";
import { dictionaryDb } from "@/lib/supabase";
import {
  getWordLikeKey,
  isSameLike,
  likeRowToWord,
  normalizeLikedWord,
  readLocalLikedWords,
  wordToLikeRow,
  writeLocalLikedWords,
} from "@/lib/likedWords";

function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || "");
  const message = String(error.message || "");
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    /user_likes|does not exist|Could not find the table/i.test(message)
  );
}

export default function useLikedWords({ userId = null, enabled = false } = {}) {
  const [likedWords, setLikedWords] = useState([]);
  const [remoteSupported, setRemoteSupported] = useState(true);
  const [synced, setSynced] = useState(false);
  const requestIdRef = useRef(0);

  // Hydrate immediately from localStorage on client mount.
  useEffect(() => {
    setLikedWords(readLocalLikedWords());
  }, []);

  // Keep in sync across browser tabs.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === "blueDictionary_likedWords") {
        setLikedWords(readLocalLikedWords());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const loadRemoteLikes = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const localWords = readLocalLikedWords();

    if (!enabled || !userId || !dictionaryDb || !remoteSupported) {
      setSynced(false);
      setLikedWords(localWords);
      return;
    }

    const { data, error } = await dictionaryDb
      .from("user_likes")
      .select("word_key, entry_id, is_community, term, term_en, definition, definition_en, attribution, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (requestId !== requestIdRef.current) return;

    if (error) {
      if (isMissingTableError(error)) {
        setRemoteSupported(false);
      }
      setSynced(false);
      setLikedWords(localWords);
      return;
    }

    const remoteWords = (data || []).map(likeRowToWord);
    // Merge remote likes first, followed by any local-only likes not yet synced.
    const merged = [...remoteWords];
    for (const localWord of localWords) {
      if (!merged.some((item) => isSameLike(item, localWord))) {
        merged.push(localWord);
      }
    }
    setLikedWords(merged);
    writeLocalLikedWords(merged);
    setSynced(true);
  }, [enabled, userId, remoteSupported]);

  useEffect(() => {
    loadRemoteLikes();
  }, [loadRemoteLikes]);

  const isWordLiked = useCallback(
    (word) => Boolean(word && likedWords.some((item) => isSameLike(item, word))),
    [likedWords]
  );

  const toggleLike = useCallback(
    async (word) => {
      const normalized = normalizeLikedWord(word);
      if (!normalized) return false;

      let nextLiked = false;
      setLikedWords((current) => {
        const exists = current.some((item) => isSameLike(item, normalized));
        nextLiked = !exists;
        const updated = exists
          ? current.filter((item) => !isSameLike(item, normalized))
          : [normalized, ...current];
        writeLocalLikedWords(updated);
        return updated;
      });

      if (enabled && userId && dictionaryDb && remoteSupported) {
        if (nextLiked) {
          const row = wordToLikeRow(normalized, userId);
          if (row) {
            const { error } = await dictionaryDb
              .from("user_likes")
              .upsert(row, { onConflict: "user_id,word_key" });
            if (error && isMissingTableError(error)) setRemoteSupported(false);
          }
        } else {
          const wordKey = getWordLikeKey(normalized);
          const { error } = await dictionaryDb
            .from("user_likes")
            .delete()
            .eq("user_id", userId)
            .eq("word_key", wordKey);
          if (error && isMissingTableError(error)) setRemoteSupported(false);
        }
      }

      return nextLiked;
    },
    [enabled, userId, remoteSupported]
  );

  const removeLike = useCallback(
    async (word) => {
      if (!word) return;
      if (isWordLiked(word)) {
        await toggleLike(word);
      }
    },
    [isWordLiked, toggleLike]
  );

  return {
    likedWords,
    isWordLiked,
    toggleLike,
    removeLike,
    refreshLikes: loadRemoteLikes,
    synced,
  };
}
