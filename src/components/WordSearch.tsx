import { useState } from "react";
import type { EmotionNode } from "../data/emotions";
import { paletteFor } from "../data/colors";
import { searchWords } from "../lib/search";
import { pathLabels } from "../lib/tree";

/**
 * Lives in the corner of the wheel's square, which a circle leaves empty, so it
 * costs the wheel no room until it is opened.
 */
export function WordSearch({ onChoose }: { onChoose: (node: EmotionNode) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const results = searchWords(query);

  const close = () => {
    setOpen(false);
    setQuery("");
  };
  const choose = (node: EmotionNode) => {
    onChoose(node);
    close();
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Find a word"
        className="absolute top-3.5 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-soft)]"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
      </button>
    );
  }

  return (
    <div
      className="absolute inset-x-2 top-2 z-20 mx-auto max-w-md rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-2 shadow-lg"
      onKeyDown={(event) => event.key === "Escape" && close()}
    >
      <form
        className="flex items-center gap-1"
        onSubmit={(event) => {
          event.preventDefault();
          if (results[0]) choose(results[0]);
        }}
      >
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Find a word"
          placeholder="Find a word, or describe it"
          autoComplete="off"
          enterKeyHint="search"
          className="min-h-11 min-w-0 flex-1 rounded-xl bg-[var(--color-ground)] px-3 text-base"
        />
        <button type="button" onClick={close} className="min-h-11 px-3 text-sm font-medium text-[var(--color-ink-soft)]">
          Close
        </button>
      </form>
      {query.trim() && (
        <ul className="mt-1 max-h-72 overflow-y-auto">
          {results.map((node) => (
            <li key={node.id}>
              <button
                type="button"
                onClick={() => choose(node)}
                className="flex min-h-12 w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-[var(--color-ground)]"
              >
                <span
                  aria-hidden
                  className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: paletteFor(node.coreId).core }}
                />
                <span className="min-w-0">
                  <span className="text-sm font-semibold">{node.label}</span>
                  <span className="ml-1.5 text-xs text-[var(--color-ink-soft)]">
                    {pathLabels(node.id).slice(1).reverse().join(" › ")}
                  </span>
                  <span className="block text-[13px] leading-snug text-[var(--color-ink-soft)]">{node.gloss}</span>
                </span>
              </button>
            </li>
          ))}
          {results.length === 0 && (
            <li className="px-3 py-3 text-sm text-[var(--color-ink-soft)]">No word on the wheel matches that.</li>
          )}
        </ul>
      )}
    </div>
  );
}
