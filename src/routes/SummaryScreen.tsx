import { useState } from "react";
import { paletteFor } from "../data/colors";
import { longDate, relativeDay } from "../lib/datetime";
import { sessionWindows, summarise, type Tally } from "../lib/sessions";
import { useStore } from "../lib/store-context";
import { summaryText } from "../lib/summary-text";
import { CopySummary } from "../components/CopySummary";
import { MarkSession } from "../components/MarkSession";
import { sortEntries } from "../lib/entries";
import { Tag } from "../components/Tag";
import { ColorEdge } from "../components/ColorEdge";
import { EmotionChip } from "../components/EmotionChip";

function StepButton({
  label,
  path,
  disabled,
  onClick,
}: {
  label: string;
  path: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] disabled:opacity-35"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={path} />
      </svg>
    </button>
  );
}

/** A horizontal bar, sized against the largest count in its group. */
function Bar({
  label,
  count,
  max,
  color,
  delay,
}: {
  label: string;
  count: number;
  max: number;
  color: string;
  delay: number;
}) {
  return (
    <li className="flex items-center gap-3 py-1">
      <span className="w-24 shrink-0 truncate text-sm">{label}</span>
      <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--color-line)]/60">
        <span
          className="block h-full origin-left animate-grow rounded-full"
          style={{ width: `${Math.max(4, (count / max) * 100)}%`, background: color, animationDelay: `${delay}ms` }}
        />
      </span>
      <span className="w-6 shrink-0 text-right text-sm tabular-nums text-[var(--color-ink-faint)]">
        {count}
      </span>
    </li>
  );
}

/**
 * Bars only mean something once the counts differ. Early on everything is a 1,
 * and four identical full-width bars say nothing while looking like they do —
 * so below that threshold this falls back to plain labelled dots.
 */
function Tallies({ items, color }: { items: Tally[]; color: (id: string) => string }) {
  const max = items[0]?.count ?? 0;

  if (max <= 1) {
    return (
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
        {items.map((tally) => (
          <li key={tally.id} className="flex items-center gap-2 text-sm">
            <span
              aria-hidden
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: color(tally.id) }}
            />
            {tally.label}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul>
      {items.map((tally, i) => (
        <Bar
          key={tally.id}
          label={tally.label}
          count={tally.count}
          max={max}
          delay={80 + i * 45}
          color={color(tally.id)}
        />
      ))}
    </ul>
  );
}

export function SummaryScreen() {
  const { store } = useStore();
  const [back, setBack] = useState(0);

  // Not memoised: both are a single pass over a few hundred entries, and the
  // window depends on the current time as much as on the store, which is
  // exactly the thing a memo cannot track.
  const now = new Date();
  const windows = sessionWindows(store, now);
  const index = Math.min(back, windows.length - 1);
  const window = windows[index]!;
  const summary = summarise(window.entries);
  const notes = sortEntries(window.entries).filter((entry) => entry.note).reverse();
  const count = `${summary.total} ${summary.total === 1 ? "check-in" : "check-ins"}`;
  const title = !window.to
    ? window.from
      ? "Since your last session"
      : "Everything so far"
    : window.from
      ? "Between sessions"
      : "Before your first session";

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-2xl px-4 py-5">
        <header>
          <div className="flex items-center gap-2">
            <h1 className="min-w-0 flex-1 text-[28px] leading-tight font-bold tracking-tight">{title}</h1>
            {windows.length > 1 && (
              <nav aria-label="Stretches between sessions" className="flex shrink-0 gap-1.5">
                <StepButton
                  label="Earlier"
                  path="m14.5 6-6 6 6 6"
                  disabled={index === windows.length - 1}
                  onClick={() => setBack(index + 1)}
                />
                <StepButton
                  label="Later"
                  path="m9.5 6 6 6-6 6"
                  disabled={index === 0}
                  onClick={() => setBack(index - 1)}
                />
              </nav>
            )}
          </div>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            {window.from
              ? `${longDate(window.from)} to ${window.to ? longDate(window.to) : "today"}, ${count}.`
              : window.to
                ? `Up to ${longDate(window.to)}, ${count}.`
                : `${count}. Mark a session below and this will cover just the time since.`}
          </p>
        </header>

        {summary.total === 0 ? (
          <p className="mt-8 text-sm leading-relaxed text-[var(--color-ink-soft)]">
            {window.to
              ? "Nothing was logged in this stretch."
              : "Nothing logged in this stretch yet. Anything you save on the wheel from here on will gather in this page, ready for next time."}
          </p>
        ) : (
          // Keyed so that stepping to another stretch plays its bars again.
          <div key={window.fromDate ?? "start"} className="animate-fade">
            <section className="mt-7">
              <h2 className="mb-2 text-sm font-semibold">
                Which feelings, broadly
              </h2>
              <Tallies
                items={summary.byCore}
                color={(id) => paletteFor(id).core}
              />
            </section>

            {notes.length > 0 && (
              <section className="mt-7">
                <h2 className="mb-2 text-sm font-semibold">In your words</h2>
                <ul className="space-y-2">
                  {notes.map((entry) => (
                    <li key={entry.id} className="relative overflow-hidden rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-3.5 pl-5">
                      <ColorEdge ids={entry.emotionIds} />
                      <p className="mb-1.5 text-xs text-[var(--color-ink-soft)]">{relativeDay(new Date(entry.at))}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {entry.emotionIds.map((id) => (
                          <EmotionChip key={id} id={id} />
                        ))}
                      </div>
                      <p className="mt-2 text-sm leading-relaxed break-words whitespace-pre-line">{entry.note}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {summary.topWords[0]!.count > 1 && (
              <section className="mt-7">
                <h2 className="mb-2 text-sm font-semibold">
                  Words you came back to
                </h2>
                <Tallies
                  items={summary.topWords.filter((t) => t.count > 1).slice(0, 12)}
                  color={(id) => paletteFor(id.split(".")[0]!).core}
                />
              </section>
            )}

            {summary.tags.length > 0 && (
              <section className="mt-7">
                <h2 className="mb-2 text-sm font-semibold">
                  What was going on
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {summary.tags.map((tally) => (
                    <li key={tally.id}>
                      <Tag label={tally.label} count={tally.count} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="mt-7 pb-4">
              <h2 className="mb-2 text-sm font-semibold">
                Every word you used
              </h2>
              <ul className="flex flex-wrap gap-1.5">
                {summary.topWords.map((tally) => (
                  <li key={tally.id}>
                    <EmotionChip id={tally.id} />
                    {tally.count > 1 && (
                      <span className="ml-1 text-xs text-[var(--color-ink-faint)] tabular-nums">
                        ×{tally.count}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
            <CopySummary text={summaryText(window, now)} />
          </div>
        )}

        <MarkSession />
      </div>
    </div>
  );
}
