/** `data-busy` holds off an app update, which would take the undo with it. */
export function UndoBar({ count, onUndo }: { count: number; onUndo: () => void }) {
  return (
    <div
      data-busy
      role="status"
      style={{ animationDuration: "8.2s" }}
      className="passing absolute inset-x-4 bottom-4 z-20 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-[var(--color-ink)] py-1.5 pr-1.5 pl-4 text-sm text-[var(--color-surface)] shadow-lg"
    >
      <span className="flex-1">{count === 1 ? "Check-in deleted" : `${count} check-ins deleted`}</span>
      <button type="button" onClick={onUndo} className="min-h-11 rounded-xl px-4 font-semibold">
        Undo
      </button>
    </div>
  );
}
