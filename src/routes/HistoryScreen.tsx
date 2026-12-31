import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteEntry, groupByDay, restoreEntries } from "../lib/entries";
import { relativeDay, timeOfDay } from "../lib/datetime";
import type { Entry } from "../lib/storage";
import { useStore } from "../lib/store-context";
import { Tag } from "../components/Tag";
import { Collapse } from "../components/Collapse";
import { ColorEdge } from "../components/ColorEdge";
import { EmotionChip } from "../components/EmotionChip";
import { UndoBar } from "../components/UndoBar";
import { EmptyState } from "../components/EmptyState";

export function HistoryScreen() {
  const { store, update } = useStore();
  const navigate = useNavigate();
  const [deleted, setDeleted] = useState<Entry[]>([]);

  // Cards closing up on their way out, and ones just brought back.
  const [leaving, setLeaving] = useState<string[]>([]);
  const [restored, setRestored] = useState<string[]>([]);

  const remove = (entry: Entry) => {
    setLeaving((current) => [...current, entry.id]);
    window.setTimeout(() => {
      update((current) => deleteEntry(current, entry.id));
      setDeleted((current) => [...current, entry]);
      setLeaving((current) => current.filter((id) => id !== entry.id));
    }, 300);
  };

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
        setRestored(deleted.map((entry) => entry.id));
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
      <div className="mx-auto max-w-2xl px-4 pt-5 pb-20">
        <h1 className="text-[28px] leading-tight font-bold tracking-tight">History</h1>
        {days.map((group) => (
          <Collapse key={group.isoDay} open={!group.entries.every((entry) => leaving.includes(entry.id))}>
          <section className="pt-6">
            <h2 className="mb-2 flex items-baseline gap-2 text-sm font-semibold text-[var(--color-ink-soft)]">
              {relativeDay(new Date(group.entries[0]!.at))}
              {group.entries.length > 1 && (
                <span className="font-normal text-[var(--color-ink-faint)]">
                  {group.entries.length} check-ins
                </span>
              )}
              {sessionDates.has(group.isoDay) && (
                <span className="rounded-full bg-[var(--color-accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-accent)]">
                  session
                </span>
              )}
            </h2>

            {group.entries.map((entry) => (
              <Collapse key={entry.id} open={!leaving.includes(entry.id)}>
              <article
                className={`${restored.includes(entry.id) ? "animate-rise" : ""} relative mb-2 overflow-hidden rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] pt-3.5 pr-3.5 pb-1.5 pl-5`}
              >
                <ColorEdge ids={entry.emotionIds} />
                <div className="flex flex-wrap items-center gap-1.5">
                  {entry.emotionIds.map((id) => (
                    <EmotionChip key={id} id={id} />
                  ))}
                </div>

                {entry.note && (
                  <p className="mt-2 text-sm leading-relaxed break-words whitespace-pre-line">{entry.note}</p>
                )}

                <div className="mt-1 flex items-center gap-2 text-xs text-[var(--color-ink-faint)]">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5 py-1.5">
                    <span className="mr-1 tabular-nums">{timeOfDay(new Date(entry.at))}</span>
                    {entry.tags.map((tag) => (
                      <Tag key={tag} label={tag} />
                    ))}
                  </div>
                  <span className="ml-auto flex shrink-0 items-center gap-1 -mr-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/?edit=${encodeURIComponent(entry.id)}`)}
                      className="min-h-11 rounded-lg px-2.5 font-medium text-[var(--color-ink-soft)]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(entry)}
                      aria-label="Delete this check-in"
                      className="min-h-11 rounded-lg px-2.5 text-[var(--color-ink-faint)]"
                    >
                      Delete
                    </button>
                  </span>
                </div>

              </article>
              </Collapse>
            ))}
          </section>
          </Collapse>
        ))}
      </div>
    </div>
    {undoBar}
    </div>
  );
}
