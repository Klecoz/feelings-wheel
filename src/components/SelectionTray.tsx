import { useState } from "react";
import { Collapse } from "./Collapse";
import { EMOTION_BY_ID } from "../data/emotions";
import { paletteFor } from "../data/colors";
import { pathLabels } from "../lib/tree";

export interface SelectionTrayProps {
  selectedIds: string[];
  /** Overridden when editing an existing check-in rather than making one. */
  saveLabel?: string;
  onRemove: (id: string) => void;
  onClear: () => void;
  onSave: () => void;
}

export function SelectionTray({ selectedIds, saveLabel, onRemove, onClear, onSave }: SelectionTrayProps) {
  // Keeps the last words on show while the tray closes.
  const [shown, setShown] = useState(selectedIds);
  if (selectedIds.length > 0 && shown !== selectedIds) setShown(selectedIds);

  return (
    <Collapse open={selectedIds.length > 0} onClosed={() => setShown([])}>
    <div className="border-t border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3 lg:px-6 lg:py-5">
      <div className="mb-3 flex flex-wrap gap-2">
        {shown.map((id) => {
          const node = EMOTION_BY_ID.get(id);
          if (!node) return null;
          const trail = pathLabels(id).slice(1).reverse().join(" › ");
          return (
            <button
              key={id}
              type="button"
              onClick={() => onRemove(id)}
              aria-label={`Remove ${node.label}`}
              className="flex animate-rise items-center gap-1.5 rounded-full py-1.5 pr-2 pl-3 text-sm font-medium"
              style={{
                background: paletteFor(node.coreId).tertiary,
                color: "var(--color-ink)",
              }}
            >
              <span>{node.label}</span>
              {trail && (
                <span className="text-[11px] opacity-60">{trail}</span>
              )}
              <span aria-hidden className="pl-0.5 text-base leading-none opacity-50">
                ×
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onClear}
          className="min-h-11 rounded-xl border border-[var(--color-line)] px-4 text-sm font-medium text-[var(--color-ink-soft)]"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={onSave}
          className="min-h-11 flex-1 rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-on-accent)]"
        >
          {saveLabel ?? `Save ${shown.length === 1 ? "this feeling" : `these ${shown.length}`}`}
        </button>
      </div>
    </div>
    </Collapse>
  );
}
