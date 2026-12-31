import { useState } from "react";
import { longDate } from "../lib/datetime";
import { markSession, startOfLocalDay, toLocalDate } from "../lib/sessions";
import { isIsoDate } from "../lib/storage";
import { useStore } from "../lib/store-context";

export function MarkSession() {
  const { store, update } = useStore();
  const [picking, setPicking] = useState(false);
  const [date, setDate] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const today = toLocalDate(new Date());
  const markedToday = store.sessions.includes(today);
  const valid = isIsoDate(date) && date <= today;

  const mark = (day: string) => {
    setMessage(
      store.sessions.includes(day)
        ? `${longDate(startOfLocalDay(day))} was already marked.`
        : `Marked ${longDate(startOfLocalDay(day))}. What came before it is one step back, using the arrows above.`,
    );
    update((current) => markSession(current, day));
    setPicking(false);
    setDate("");
  };

  return (
    <section className="mt-7 rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
      <h2 className="text-sm font-semibold">Had a session?</h2>
      <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
        Marking it starts a fresh stretch. You can still look back at earlier ones.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={markedToday}
          onClick={() => mark(today)}
          className="min-h-11 rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-on-accent)] disabled:bg-[var(--color-accent-soft)] disabled:text-[var(--color-accent)]"
        >
          {markedToday ? "Session marked for today" : "Mark a session today"}
        </button>
        <button
          type="button"
          aria-expanded={picking}
          onClick={() => setPicking(!picking)}
          className="min-h-11 rounded-xl border border-[var(--color-line)] px-4 text-sm font-medium"
        >
          Another day
        </button>
      </div>
      {picking && (
        <div className="mt-3 flex gap-2">
          <input
            type="date"
            aria-label="Session date"
            value={date}
            max={today}
            onChange={(event) => setDate(event.target.value)}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--color-line)] bg-[var(--color-ground)] px-3 text-base"
          />
          <button
            type="button"
            disabled={!valid}
            onClick={() => mark(date)}
            className="min-h-11 rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-on-accent)] disabled:opacity-40"
          >
            Mark
          </button>
        </div>
      )}
      {message && (
        <p role="status" className="mt-3 text-sm text-[var(--color-accent)]">
          {message}
        </p>
      )}
    </section>
  );
}
