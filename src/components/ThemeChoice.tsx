import { useState } from "react";
import { loadTheme, setTheme, type ThemeChoice as Choice } from "../lib/theme";

const OPTIONS: { value: Choice; label: string }[] = [
  { value: "system", label: "Automatic" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function ThemeChoice() {
  const [choice, setChoice] = useState(loadTheme);
  return (
    <div className="mt-3 flex rounded-xl bg-[var(--color-ground)] p-1">
      {OPTIONS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={choice === value}
          onClick={() => {
            setTheme(value);
            setChoice(value);
          }}
          className={`min-h-11 flex-1 rounded-lg px-2 text-sm font-medium ${
            choice === value
              ? "bg-[var(--color-accent)] text-[var(--color-on-accent)]"
              : "text-[var(--color-ink-soft)]"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
