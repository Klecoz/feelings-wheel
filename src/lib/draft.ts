import { EMOTION_BY_ID } from "../data/emotions";

/**
 * Words picked but not saved yet. Kept for the life of the tab so that glancing
 * at History, or the app reloading into a new version, does not lose them.
 */
const DRAFT_KEY = "feelings-wheel/draft";

export function loadDraft(): string[] {
  try {
    const raw: unknown = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "[]");
    return Array.isArray(raw)
      ? raw.filter((id): id is string => typeof id === "string" && EMOTION_BY_ID.has(id))
      : [];
  } catch {
    return [];
  }
}

export function saveDraft(ids: readonly string[]): void {
  try {
    if (ids.length) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(ids));
    else sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // A draft is a convenience; losing it must never break picking a word.
  }
}
