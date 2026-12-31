import type { Ring } from "./emotions";

/**
 * The classic wheel's color coding (angry red, sad blue, happy yellow) in three
 * strengths, strongest at the center. The two outer strengths live in index.css
 * as --<core>-2 and --<core>-3, because dark mode needs deep versions of them.
 */
export interface CorePalette {
  core: string;
  /** Text that reads on `core`. */
  on: string;
  secondary: string;
  tertiary: string;
}

const WHITE = "#ffffff";
const INK = "#1d1d1f";

const CORE: Record<string, [core: string, on: string]> = {
  // Yellow dark enough for white text stops looking happy, so its text is dark.
  happy: ["#F2B632", INK],
  surprised: ["#0F7F76", WHITE],
  bad: ["#45803A", WHITE],
  fearful: ["#BF550C", WHITE],
  angry: ["#C73A3A", WHITE],
  disgusted: ["#8250A8", WHITE],
  sad: ["#2F6DB8", WHITE],
};

export function paletteFor(coreId: string): CorePalette {
  const known = CORE[coreId];
  if (!known) {
    return { core: "#6e6e73", on: WHITE, secondary: "var(--color-line)", tertiary: "var(--color-line)" };
  }
  return {
    core: known[0],
    on: known[1],
    secondary: `var(--${coreId}-2)`,
    tertiary: `var(--${coreId}-3)`,
  };
}

export function fillFor(coreId: string, ring: Ring): string {
  return paletteFor(coreId)[ring];
}

export function textFor(ring: Ring, coreId = ""): string {
  return ring === "core" ? paletteFor(coreId).on : "var(--color-ink)";
}
