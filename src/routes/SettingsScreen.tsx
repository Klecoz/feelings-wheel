import { useEffect, useRef, useState } from "react";
import { longDate } from "../lib/datetime";
import { startOfLocalDay, unmarkSession } from "../lib/sessions";
import { ImportError, exportJson, importJson, suggestedFilename } from "../lib/transfer";
import { useStore } from "../lib/store-context";
import { ThemeChoice } from "../components/ThemeChoice";
import { OverviewChoice } from "../components/OverviewChoice";
import { storageDurability, type Durability } from "../lib/persistence";

export function SettingsScreen() {
  const { store, update } = useStore();
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [durability, setDurability] = useState<Durability>("unknown");

  useEffect(() => {
    void storageDurability().then(setDurability);
  }, []);

  const download = () => {
    const blob = new Blob([exportJson(store)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = suggestedFilename();
    link.click();
    URL.revokeObjectURL(url);
    setProblem(null);
    setMessage(`Exported ${store.entries.length} check-ins.`);
  };

  const readFile = async (file: File) => {
    setMessage(null);
    setProblem(null);
    try {
      const text = await file.text();
      // Merge inside the update so it applies to whatever is actually stored
      // now, not to the copy this tab happened to load.
      let result = importJson(text, store);
      update((current) => {
        result = importJson(text, current);
        return result.store;
      });
      const n = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;
      const changes = [
        result.added && `${n(result.added, "check-in")} added`,
        result.updated && `${n(result.updated, "check-in")} updated`,
        result.removed && `${n(result.removed, "check-in")} removed (deleted on the other device)`,
        result.sessionsAdded && `${n(result.sessionsAdded, "session date")} added`,
      ].filter(Boolean);
      setMessage(
        changes.length ? `${changes.join(", ")}.` : "Nothing in that file was new.",
      );
    } catch (error) {
      setProblem(
        error instanceof ImportError
          ? error.message
          : "That file could not be read.",
      );
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-2xl px-4 py-5">
        <h1 className="text-[28px] leading-tight font-bold tracking-tight">Settings</h1>

        <section className="mt-6 rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
          <h2 className="font-semibold">Appearance</h2>
          <ThemeChoice />
        </section>

        <section className="mt-5 rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
          <h2 className="font-semibold">When you open the wheel</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-ink-soft)]">
            What the wheel shows before you tap anything. Opening a feeling looks
            the same either way.
          </p>
          <OverviewChoice
            value={store.overview}
            onChange={(overview) => update((current) => ({ ...current, overview }))}
          />
        </section>

        <section className="mt-5 rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
          <h2 className="font-semibold">Your data</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-ink-soft)]">
            {store.entries.length} {store.entries.length === 1 ? "check-in" : "check-ins"}
            {store.sessions.length > 0 &&
              ` and ${store.sessions.length} session ${store.sessions.length === 1 ? "date" : "dates"}`}
            , held in this browser on this device.
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-ink-faint)]">
            Nothing is sent anywhere, because there is nowhere for it to go.
            Clearing this browser's data erases it, so export if you would mind
            losing it.
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-ink-faint)]">
            {durability === "persisted"
              ? "This browser has agreed to keep it, rather than clearing it to free up space."
              : durability === "best-effort"
                ? "This browser has not promised to keep it — it may be cleared if space runs low, or after a stretch of not opening the app. Adding this to your home screen makes that much less likely."
                : "This browser will not say whether it intends to keep it."}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={download}
              className="min-h-11 rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-on-accent)]"
            >
              Export to a file
            </button>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="min-h-11 rounded-xl border border-[var(--color-line)] px-4 text-sm font-medium"
            >
              Import a file
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void readFile(file);
                event.target.value = "";
              }}
            />
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[var(--color-ink-faint)]">
            Importing combines the file with what is here. The latest edit wins,
            and anything you deleted on one device is deleted on the other.
          </p>

          {message && <p className="mt-3 text-sm text-[var(--color-accent)]">{message}</p>}
          {problem && <p className="mt-3 text-sm font-medium text-[var(--color-danger)]">{problem}</p>}
        </section>

        <section className="mt-5 rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
          <h2 className="font-semibold">Session dates</h2>
          {store.sessions.length === 0 ? (
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-ink-soft)]">
              None marked yet. The summary uses these to work out what counts as
              “since last time”.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-[var(--color-line)]">
              {[...store.sessions].reverse().map((date) => (
                <li key={date} className="flex items-center gap-3 py-2">
                  <span className="flex-1 text-sm">{longDate(startOfLocalDay(date))}</span>
                  <button
                    type="button"
                    onClick={() => update((current) => unmarkSession(current, date))}
                    className="min-h-9 rounded-lg border border-[var(--color-line)] px-3 text-xs font-medium text-[var(--color-ink-soft)]"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-5 px-1 pb-8">
          <h2 className="text-sm font-semibold text-[var(--color-ink-soft)]">About</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-ink-faint)]">
            The wheel follows Geoffrey Roberts' feelings wheel: 7 core emotions,
            41 more specific words, and 130 in total. You can pick a word at any
            level — sometimes “Bad” is as precise as it gets, and that counts.
          </p>
        </section>
      </div>
    </div>
  );
}
