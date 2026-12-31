import { useState } from "react";
import { paletteFor } from "../data/colors";
import { longDate } from "../lib/datetime";
import {
  markSession,
  summarise,
  toLocalDate,
  windowSinceLastSession,
  type Tally,
} from "../lib/sessions";
import { useStore } from "../lib/store-context";
import { summaryText } from "../lib/summary-text";
import { CopySummary } from "../components/CopySummary";
import { EmotionChip } from "../components/EmotionChip";

/** A horizontal bar, sized against the largest count in its group. */
function Bar({ label, count, max, color }: { label: string; count: number; max: number; color: string }) {
  return (
    <li className="flex items-center gap-3 py-1">
      <span className="w-28 shrink-0 truncate text-sm">{label}</span>
      <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--color-ground)]">
        <span
          className="block h-full rounded-full"
          style={{ width: `${Math.max(4, (count / max) * 100)}%`, background: color }}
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
      {items.map((tally) => (
        <Bar
          key={tally.id}
          label={tally.label}
          count={tally.count}
          max={max}
          color={color(tally.id)}
        />
      ))}
    </ul>
  );
}

export function SummaryScreen() {
  const { store, update } = useStore();
  const [justMarked, setJustMarked] = useState(false);

  // Not memoised: both are a single pass over a few hundred entries, and the
  // window depends on the current time as much as on the store, which is
  // exactly the thing a memo cannot track.
  const now = new Date();
  const window = windowSinceLastSession(store, now);
  const summary = summarise(window.entries);

  const today = toLocalDate(now);
  const alreadyMarkedToday = store.sessions.includes(today);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-2xl px-4 py-5">
        <header>
          <h1 className="text-xl font-semibold">
            {window.fromDate ? "Since your last session" : "Everything so far"}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            {window.fromDate
              ? `From ${longDate(window.from!)} to today — ${summary.total} ${
                  summary.total === 1 ? "check-in" : "check-ins"
                }.`
              : `${summary.total} ${summary.total === 1 ? "check-in" : "check-ins"}. Mark a session below and this will cover just the time since.`}
          </p>
        </header>

        {summary.total === 0 ? (
          <p className="mt-8 text-sm leading-relaxed text-[var(--color-ink-soft)]">
            Nothing logged in this stretch yet. Anything you save on the wheel
            from here on will gather in this page, ready for next time.
          </p>
        ) : (
          <>
            <CopySummary text={summaryText(window, now)} />
            <section className="mt-7">
              <h2 className="mb-2 text-sm font-semibold text-[var(--color-ink-soft)]">
                Which feelings, broadly
              </h2>
              <Tallies
                items={summary.byCore}
                color={(id) => paletteFor(id).core}
              />
            </section>

            {summary.topWords[0]!.count > 1 && (
              <section className="mt-7">
                <h2 className="mb-2 text-sm font-semibold text-[var(--color-ink-soft)]">
                  Words you came back to
                </h2>
                <Tallies
                  items={summary.topWords.filter((t) => t.count > 1).slice(0, 12)}
                  color={(id) => paletteFor(id.split(".")[0]!).secondary}
                />
              </section>
            )}

            {summary.tags.length > 0 && (
              <section className="mt-7">
                <h2 className="mb-2 text-sm font-semibold text-[var(--color-ink-soft)]">
                  What was going on
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {summary.tags.map((tally) => (
                    <li
                      key={tally.id}
                      className="rounded-full bg-[var(--color-accent-soft)] px-3 py-1.5 text-sm"
                    >
                      {tally.label}
                      <span className="ml-1.5 text-[var(--color-ink-faint)] tabular-nums">
                        {tally.count}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="mt-7 pb-4">
              <h2 className="mb-2 text-sm font-semibold text-[var(--color-ink-soft)]">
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
          </>
        )}

        <section className="mt-9 rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
          <h2 className="text-sm font-semibold">Had a session?</h2>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            Marking it starts a fresh window, so next time this page covers only
            what happened since.
          </p>
          <button
            type="button"
            disabled={alreadyMarkedToday}
            onClick={() => {
              update((current) => markSession(current, today));
              setJustMarked(true);
            }}
            className="mt-3 min-h-11 rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-white disabled:bg-[var(--color-accent-soft)] disabled:text-[var(--color-accent)]"
          >
            {alreadyMarkedToday ? "Session marked for today" : "Mark a session today"}
          </button>
          {justMarked && !alreadyMarkedToday && (
            <p className="mt-2 text-sm text-[var(--color-accent)]">Marked.</p>
          )}
        </section>
      </div>
    </div>
  );
}
