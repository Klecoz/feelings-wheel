export function Tag({ label, count }: { label: string; count?: number }) {
  return (
    <span className="inline-flex items-baseline gap-1.5 rounded-full bg-[var(--color-accent-soft)] px-2.5 py-0.5 text-[13px] text-[var(--color-ink)]">
      {label}
      {count !== undefined && count > 1 && (
        <span className="text-xs text-[var(--color-ink-soft)] tabular-nums">×{count}</span>
      )}
    </span>
  );
}
