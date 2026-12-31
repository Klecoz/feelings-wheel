import { paletteFor } from "../data/colors";
import { coreIdOf } from "../lib/tree";

/** One band per feeling, so a run of cards shows the mix at a glance. */
export function ColorEdge({ ids }: { ids: string[] }) {
  return (
    <span aria-hidden className="absolute inset-y-0 left-0 flex w-1.5 flex-col">
      {ids.map((id) => (
        <span key={id} className="flex-1" style={{ background: paletteFor(coreIdOf(id)).core }} />
      ))}
    </span>
  );
}
