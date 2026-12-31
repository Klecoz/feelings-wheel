import { useState } from "react";

export function CopySummary({ text }: { text: string }) {
  // Remembering what was copied, not just that something was, means the label
  // resets by itself if the summary changes.
  const [copied, setCopied] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => void copy()}
        className="min-h-11 w-full rounded-xl border border-[var(--color-accent)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-accent)]"
      >
        {copied === text ? "Copied" : "Copy this summary as text"}
      </button>
      {failed && (
        <div className="mt-2">
          <p className="text-sm text-[var(--color-ink-soft)]">
            This browser blocked copying. Select the text below instead.
          </p>
          <textarea
            readOnly
            value={text}
            rows={8}
            aria-label="Summary as text"
            className="mt-2 w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-3 text-base"
          />
        </div>
      )}
    </div>
  );
}
