import { EMOTION_BY_ID } from "../data/emotions";
import { paletteFor } from "../data/colors";
import { pathLabels } from "../lib/tree";

/**
 * There are no hover tooltips anywhere in this app, because a phone has no
 * hover. Touching a wedge both selects it and explains it here. It is also where
 * the word is large and level, whatever its angle on the wheel.
 */
export function InfoStrip({
  id,
  onPickCore,
}: {
  id: string | null;
  /** Set while an open core could itself be picked. */
  onPickCore?: () => void;
}) {
  const node = id ? EMOTION_BY_ID.get(id) : undefined;

  if (!node) {
    return (
      <div className="flex min-h-22 [@media(min-height:640px)]:min-h-27 items-center px-5 py-4 text-[15px] text-[var(--color-ink-soft)] lg:px-6 lg:text-lg">
        Touch any word to see what it means.
      </div>
    );
  }

  const trail = pathLabels(node.id).slice(1).reverse();

  return (
    <div className="flex min-h-22 [@media(min-height:640px)]:min-h-27 items-center gap-3 px-5 py-3.5 lg:flex-col lg:items-stretch lg:px-6 lg:py-6">
      <div key={node.id} className="min-w-0 flex-1 animate-rise">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <h2 className="text-[22px] leading-tight font-bold tracking-tight lg:text-3xl">{node.label}</h2>
          <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-[var(--color-ink-soft)]">
            <span
              aria-hidden
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: paletteFor(node.coreId).core }}
            />
            {trail.join(" › ")}
          </span>
        </div>
        <p className="mt-1 text-[15px] leading-snug text-[var(--color-ink-soft)] lg:mt-2 lg:text-lg">{node.gloss}</p>
      </div>
      {onPickCore && (
        <button
          type="button"
          onClick={onPickCore}
          className="min-h-11 shrink-0 rounded-full bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-on-accent)]"
        >
          Pick {node.label}
        </button>
      )}
    </div>
  );
}
