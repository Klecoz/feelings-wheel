import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteEntry, groupByDay, restoreEntries } from "../lib/entries";
import { relativeDay, timeOfDay } from "../lib/datetime";
import type { Entry } from "../lib/storage";
import { useStore } from "../lib/store-context";
import { EmotionChip } from "../components/EmotionChip";
import { UndoBar } from "../components/UndoBar";
import { EmptyState } from "../components/EmptyState";

export function HistoryScreen() {
  const { store, update } = useStore();
  const navigate = useNavigate();
  const [deleted, setDeleted] = useState<Entry[]>([]);

  // Each further delete restarts the clock and joins the same undo.
  useEffect(() => {
    if (deleted.length === 0) return;
    const timer = window.setTimeout(() => setDeleted([]), 8000);
    return () => window.clearTimeout(timer);
  }, [deleted]);

  const undoBar = deleted.length > 0 && (
    <UndoBar
      count={deleted.length}
      onUndo={() => {
        update((current) => restoreEntries(current, deleted));
        setDeleted([]);
      }}
    />
  );

  const days = useMemo(() => groupByDay(store.entries), [store.entries]);
  const sessionDates = useMemo(() => new Set(store.sessions), [store.sessions]);

  if (days.length === 0) {
    return (
      <div className="relative flex flex-1 flex-col">
      <EmptyState
        title="No check-ins yet"
        body="Whatever you tap on the wheel is saved here, newest first, so you can look back over a week without having to remember it."
        action={{ to: "/", label: "Open the wheel" }}
      />
      {undoBar}
      </div>
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-2xl px-4 pt-4 pb-20">
        {days.map((group) => (
          <section key={group.isoDay}>
            <h2 className="mt-6 mb-2 flex items-baseline gap-2 text-sm font-semibold text-[var(--color-ink-soft)] first:mt-0">
              {relativeDay(new Date(group.entries[0]!.at))}
              <span className="font-normal text-[var(--color-ink-faint)]">
                {group.entries.length} {group.entries.length === 1 ? "check-in" : "check-ins"}
              </span>
              {sessionDates.has(group.isoDay) && (
                <span className="rounded-full bg-[var(--color-accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-accent)]">
                  session
                </span>
              )}
            </h2>

            {group.entries.map((entry) => (
              <article
                key={entry.id}
                className="mb-1.5 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-2.5"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  {entry.emotionIds.map((id) => (
                    <EmotionChip key={id} id={id} />
                  ))}
                </div>

                {entry.note && (
                  <p className="mt-2 text-sm leading-relaxed break-words whitespace-pre-line">{entry.note}</p>
                )}

                <div className="mt-1.5 flex items-center gap-2 text-xs text-[var(--color-ink-faint)]">
                  <span className="tabular-nums">{timeOfDay(new Date(entry.at))}</span>
                  {entry.tags.length > 0 && (
                    <span className="truncate">· {entry.tags.join(" · ")}</span>
                  )}
                  <span className="ml-auto flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/?edit=${encodeURIComponent(entry.id)}`)}
                      className="min-h-8 rounded-lg px-2 font-medium text-[var(--color-ink-soft)]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        update((current) => deleteEntry(current, entry.id));
                        setDeleted((current) => [...current, entry]);
                      }}
                      aria-label="Delete this check-in"
                      className="min-h-8 rounded-lg px-2 text-[var(--color-ink-faint)]"
                    >
                      Delete
                    </button>
                  </span>
                </div>

              </article>
            ))}
          </section>
        ))}
      </div>
    </div>
    {undoBar}
    </div>
  );
}
