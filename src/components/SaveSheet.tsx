import { useCallback, useEffect, useRef, useState } from "react";
import { EMOTION_BY_ID } from "../data/emotions";
import { toDatetimeLocal, fromDatetimeLocal } from "../lib/datetime";
import { normaliseTags } from "../lib/entries";

export interface SaveSheetProps {
  title: string;
  selectedIds: string[];
  initialAt: Date;
  initialTags: string[];
  initialNote: string;
  knownTags: string[];
  /** Once the sheet has finished leaving. */
  onClosed: (saved: boolean) => void;
  onSave: (at: Date, tags: string[], note: string) => void;
}

/**
 * Everything here except the feelings themselves is optional. The whole sheet
 * is one tap from done — a check-in you have to fill in is a check-in you stop
 * making.
 */
export function SaveSheet({
  title,
  selectedIds,
  initialAt,
  initialTags,
  initialNote,
  knownTags,
  onClosed,
  onSave,
}: SaveSheetProps) {
  const [when, setWhen] = useState(() => toDatetimeLocal(initialAt));
  const [tags, setTags] = useState<string[]>(initialTags);
  const [note, setNote] = useState(initialNote);
  const [draft, setDraft] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);

  // Saving happens at once; only the sheet takes its time to leave.
  const [closing, setClosing] = useState(false);
  const close = useCallback(
    (saved: boolean) => {
      setClosing(true);
      window.setTimeout(() => onClosed(saved), 200);
    },
    [onClosed],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !closing) close(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, closing]);

  const addTag = (raw: string) => {
    const [tag] = normaliseTags([raw]);
    if (!tag || tags.includes(tag)) {
      setDraft("");
      return;
    }
    setTags([...tags, tag]);
    setDraft("");
  };

  const parsed = fromDatetimeLocal(when);
  const suggestions = knownTags.filter((tag) => !tags.includes(tag)).slice(0, 6);

  return (
    <div
      className={`fixed inset-0 z-50 flex animate-fade items-end justify-center bg-black/40 transition-opacity duration-200 sm:items-center ${closing ? "opacity-0" : ""}`}
      onClick={(event) => event.target === event.currentTarget && !closing && close(false)}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[88vh] w-full animate-sheet overflow-y-auto rounded-t-3xl bg-[var(--color-surface)] p-5 sm:max-w-md sm:animate-rise sm:rounded-3xl transition-transform duration-200 ease-in ${closing ? "translate-y-full sm:translate-y-3" : ""}`}
        style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
      >
        <h2 className="text-lg font-semibold">{title}</h2>

        <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
          {selectedIds
            .map((id) => EMOTION_BY_ID.get(id)?.label)
            .filter(Boolean)
            .join(", ")}
        </p>

        <label className="mt-5 block text-sm font-medium">
          When
          <input
            type="datetime-local"
            value={when}
            onChange={(event) => setWhen(event.target.value)}
            className="mt-1.5 block min-h-11 w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-ground)] px-3 text-base"
          />
        </label>
        {!parsed && (
          <p className="mt-1 text-xs text-[var(--color-danger)]">
            That date is not valid, so it cannot be saved yet.
          </p>
        )}

        <div className="mt-5">
          <span className="text-sm font-medium">
            Tags <span className="text-[var(--color-ink-faint)]">(optional)</span>
          </span>

          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTags(tags.filter((t) => t !== tag))}
                  aria-label={`Remove tag ${tag}`}
                  className="rounded-full bg-[var(--color-accent-soft)] px-3 py-1.5 text-sm"
                >
                  {tag} <span aria-hidden className="opacity-50">×</span>
                </button>
              ))}
            </div>
          )}

          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === ",") {
                event.preventDefault();
                addTag(draft);
              }
            }}
            onBlur={() => draft && addTag(draft)}
            placeholder="work, family, sleep…"
            className="mt-2 block min-h-11 w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-ground)] px-3 text-base"
          />

          {suggestions.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {suggestions.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => addTag(tag)}
                  className="rounded-full border border-[var(--color-line)] px-2.5 py-1 text-xs text-[var(--color-ink-soft)]"
                >
                  + {tag}
                </button>
              ))}
            </div>
          )}
        </div>

        <label className="mt-5 block text-sm font-medium">
          Note <span className="text-[var(--color-ink-faint)]">(optional)</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            placeholder="What was happening?"
            className="mt-1.5 block w-full resize-y rounded-xl border border-[var(--color-line)] bg-[var(--color-ground)] px-3 py-2.5 text-base font-normal"
          />
        </label>

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            disabled={closing}
            onClick={() => close(false)}
            className="min-h-12 rounded-xl border border-[var(--color-line)] px-5 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!parsed || closing}
            onClick={() => {
              if (!parsed) return;
              onSave(parsed, tags, note);
              close(true);
            }}
            className="min-h-12 flex-1 rounded-xl bg-[var(--color-accent)] px-5 text-sm font-semibold text-[var(--color-on-accent)] disabled:opacity-40"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
