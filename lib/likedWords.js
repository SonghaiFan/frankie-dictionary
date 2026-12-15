export const LIKED_WORDS_STORAGE_KEY = "blueDictionary_likedWords";

export function isSameLike(a, b) {
  if (!a || !b) return false;
  return a.community || b.community
    ? Boolean(a.community && b.community && a.id && a.id === b.id)
    : a.中文 === b.中文;
}

export function getWordLikeKey(word) {
  if (!word) return "";
  if (word.community && word.id) return `c:${word.id}`;
  return `b:${String(word.中文 || "").trim()}`;
}

export function normalizeLikedWord(word) {
  if (!word || !word.中文) return null;
  const community = Boolean(word.community && word.id);
  return {
    key: word.key || (community ? `c:${word.id}` : `b:${word.中文}`),
    ...(community ? { id: word.id, community: true } : {}),
    中文: String(word.中文 || "").trim(),
    英文: String(word.英文 || "").trim(),
    释义: String(word.释义 || "").trim(),
    英文释义: String(word.英文释义 || "").trim(),
    出处: String(word.出处 || "").trim(),
  };
}

export function readLocalLikedWords() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LIKED_WORDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeLikedWord).filter(Boolean);
  } catch {
    return [];
  }
}

export function writeLocalLikedWords(words) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LIKED_WORDS_STORAGE_KEY, JSON.stringify(words));
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

export function likeRowToWord(row) {
  const community = Boolean(row.is_community && row.entry_id);
  return {
    key: row.word_key || (community ? `c:${row.entry_id}` : `b:${row.term}`),
    ...(community ? { id: row.entry_id, community: true } : {}),
    中文: row.term,
    英文: row.term_en || "",
    释义: row.definition || "",
    英文释义: row.definition_en || "",
    出处: row.attribution || "",
    liked_at: row.created_at,
  };
}

export function wordToLikeRow(word, userId) {
  const normalized = normalizeLikedWord(word);
  if (!normalized) return null;
  return {
    user_id: userId,
    word_key: getWordLikeKey(normalized),
    entry_id: normalized.community && normalized.id ? normalized.id : null,
    is_community: Boolean(normalized.community && normalized.id),
    term: normalized.中文.slice(0, 40),
    term_en: normalized.英文.slice(0, 80),
    definition: normalized.释义.slice(0, 200),
    definition_en: normalized.英文释义.slice(0, 300),
    attribution: normalized.出处.slice(0, 40),
  };
}
