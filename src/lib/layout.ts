import { CORES, EMOTIONS, type EmotionNode } from "../data/emotions";
import { fitFontSize, labelLines, type Orientation } from "./labels";
import { TAU, alignAngle, lerp } from "./geometry";

/**
 * Two layouts of the same 130 nodes, and a tween between them.
 *
 * Overview  - all 7 cores plus their secondary ring. 48 wedges, every label
 *             legible on a phone. The tertiary ring is parked at the rim with
 *             zero thickness rather than removed, so the wedge count never
 *             changes and the tween has something to animate into.
 * Focus(x)  - core x expands to 280 degrees and shows its secondary AND
 *             tertiary rings; the other 6 cores compress into the remaining 80
 *             degrees as a collar of full-depth wedges you can tap to switch.
 *
 * Every node appears in every layout, so `computeLayout` always returns the
 * same 130 keys and interpolation is a plain per-field lerp.
 */

export interface WedgeLayout {
  id: string;
  startAngle: number;
  endAngle: number;
  innerRadius: number;
  outerRadius: number;
  opacity: number;
}

export type Layout = Map<string, WedgeLayout>;

/** Radii as a fraction of the wheel's outer radius. */
const HUB = 0.17;
const RIM = 1;

const OVERVIEW_RINGS = {
  core: [HUB, 0.52],
  secondary: [0.52, RIM],
} as const;

/**
 * The open core is only a thin collar of color: its name is in the hub, and the
 * depth saved goes to making its words larger.
 */
const FOCUS_CORE_RIM = 0.205;

/** How much of the circle the focused core claims. */
const FOCUS_SPAN = (280 / 360) * TAU;

const secondaryCount = (coreId: string) =>
  EMOTIONS.filter((n) => n.ring === "secondary" && n.coreId === coreId).length;

/**
 * Where the open core's two word rings meet. Each core has its own number of
 * words and its own longest word, so no single split suits them all; this picks
 * the one that lets the smaller of the two rings have the largest type.
 */
const splits = new Map<string, number>();
function focusSplit(coreId: string): number {
  const known = splits.get(coreId);
  if (known !== undefined) return known;

  const inCore = EMOTIONS.filter((n) => n.coreId === coreId);
  const seconds = inCore.filter((n) => n.ring === "secondary");
  const thirds = inCore.filter((n) => n.ring === "tertiary");
  const typeSize = (nodes: EmotionNode[], innerRadius: number, outerRadius: number) => {
    const wedge: WedgeLayout = {
      id: "",
      startAngle: 0,
      endAngle: FOCUS_SPAN / nodes.length,
      innerRadius,
      outerRadius,
      opacity: 1,
    };
    const smallest = (orientation: Orientation) =>
      Math.min(...nodes.map((n) => fitFontSize(labelLines(n.label), wedge, 197, orientation)));
    return Math.max(smallest("radial"), smallest("tangential"));
  };

  let best = { split: 0.6, size: 0 };
  for (let split = 0.45; split <= 0.8; split += 0.005) {
    const size = Math.min(
      typeSize(seconds, FOCUS_CORE_RIM, split),
      typeSize(thirds, split, RIM),
    );
    if (size > best.size) best = { split, size };
  }
  splits.set(coreId, best.split);
  return best.split;
}

/** A collapsed wedge: present in the map, invisible on screen. */
function parked(id: string, angle: number): WedgeLayout {
  return {
    id,
    startAngle: angle,
    endAngle: angle,
    innerRadius: RIM,
    outerRadius: RIM,
    opacity: 0,
  };
}

/**
 * Cores are sized by how many secondary words they hold, not equally. Happy has
 * 9 and Bad has 4; splitting the circle evenly would make Happy's words less
 * than half the width of Bad's. Sizing by weight makes every secondary wedge
 * identical, which is what keeps the outer ring tappable.
 */
function coreAngles(order: EmotionNode[], from: number, span: number) {
  const weights = order.map((c) => secondaryCount(c.id));
  const total = weights.reduce((a, b) => a + b, 0);
  const out = new Map<string, { start: number; end: number }>();
  let cursor = from;
  order.forEach((core, i) => {
    const width = (span * (weights[i] ?? 1)) / total;
    out.set(core.id, { start: cursor, end: cursor + width });
    cursor += width;
  });
  return out;
}

/**
 * How much of the wheel the resting screen shows.
 *
 * "full" is the default and what the app has always done: 7 cores plus all 41
 * secondary words. "cores" shows only the 7, each filling the whole disc — the
 * narrowest tap target goes from about 20px to 64px on a 390px phone, and you
 * open onto 7 words rather than 48. What it costs is the map of the whole
 * vocabulary at a glance, which is why it is a preference rather than a change.
 *
 * Core ANGLES are identical either way, so a focused core still grows out of
 * exactly where it sat and switching the setting cannot move the wheel.
 */
export type OverviewMode = "full" | "cores";

function overviewLayout(mode: OverviewMode): Layout {
  const layout: Layout = new Map();
  const spans = coreAngles(CORES, 0, TAU);
  const showSecondary = mode === "full";

  for (const core of CORES) {
    const span = spans.get(core.id)!;
    layout.set(core.id, {
      id: core.id,
      startAngle: span.start,
      endAngle: span.end,
      innerRadius: OVERVIEW_RINGS.core[0],
      outerRadius: showSecondary ? OVERVIEW_RINGS.core[1] : RIM,
      opacity: 1,
    });

    const seconds = EMOTIONS.filter((n) => n.ring === "secondary" && n.coreId === core.id);
    const width = (span.end - span.start) / seconds.length;
    seconds.forEach((second, i) => {
      const start = span.start + i * width;
      layout.set(
        second.id,
        showSecondary
          ? {
              id: second.id,
              startAngle: start,
              endAngle: start + width,
              innerRadius: OVERVIEW_RINGS.secondary[0],
              outerRadius: OVERVIEW_RINGS.secondary[1],
              opacity: 1,
            }
          : // Parked in the slot it would occupy, so opening a core unfolds its
            // words from where they belong instead of sliding in from elsewhere.
            parked(second.id, start + width / 2),
      );
      // Tertiary words fold into the middle of their parent, so opening a core
      // looks like they unfold from it rather than fading in from nowhere.
      for (const third of EMOTIONS.filter((n) => n.parentId === second.id)) {
        layout.set(third.id, parked(third.id, start + width / 2));
      }
    });
  }
  return layout;
}

function focusLayout(focusedId: string): Layout {
  const layout: Layout = new Map();
  // Core angles match in both modes, so either gives the same centres.
  const overview = overviewLayout("full");

  // Keep the focused core centred where it already sits, so it grows out of
  // its own position instead of the wheel spinning to meet it.
  const base = overview.get(focusedId)!;
  const centre = (base.startAngle + base.endAngle) / 2;
  const split = focusSplit(focusedId);
  const focusStart = centre - FOCUS_SPAN / 2;
  const focusEnd = centre + FOCUS_SPAN / 2;

  const focused = CORES.find((c) => c.id === focusedId)!;
  const index = CORES.indexOf(focused);
  // The others keep their clockwise order, continuing from the focused core.
  const others = [...CORES.slice(index + 1), ...CORES.slice(0, index)];
  const collar = coreAngles(others, focusEnd, TAU - FOCUS_SPAN);

  for (const core of CORES) {
    if (core.id !== focusedId) {
      const span = collar.get(core.id)!;
      const reference = overview.get(core.id)!;
      const shift = alignAngle(span.start, reference.startAngle) - span.start;
      layout.set(core.id, {
        id: core.id,
        startAngle: span.start + shift,
        endAngle: span.end + shift,
        innerRadius: HUB,
        outerRadius: RIM,
        opacity: 1,
      });
      // Everything under an unfocused core parks at that core's middle.
      const parkAt = (span.start + span.end) / 2 + shift;
      for (const node of EMOTIONS) {
        if (node.coreId === core.id && node.ring !== "core") {
          layout.set(node.id, parked(node.id, parkAt));
        }
      }
      continue;
    }

    layout.set(core.id, {
      id: core.id,
      startAngle: focusStart,
      endAngle: focusEnd,
      innerRadius: HUB,
      outerRadius: FOCUS_CORE_RIM,
      opacity: 1,
    });

    const seconds = EMOTIONS.filter((n) => n.ring === "secondary" && n.coreId === core.id);
    const width = FOCUS_SPAN / seconds.length;
    seconds.forEach((second, i) => {
      const start = focusStart + i * width;
      layout.set(second.id, {
        id: second.id,
        startAngle: start,
        endAngle: start + width,
        innerRadius: FOCUS_CORE_RIM,
        outerRadius: split,
        opacity: 1,
      });
      const thirds = EMOTIONS.filter((n) => n.parentId === second.id);
      const thirdWidth = width / thirds.length;
      thirds.forEach((third, j) => {
        layout.set(third.id, {
          id: third.id,
          startAngle: start + j * thirdWidth,
          endAngle: start + (j + 1) * thirdWidth,
          innerRadius: split,
          outerRadius: RIM,
          opacity: 1,
        });
      });
    });
  }
  return layout;
}

export function computeLayout(
  focusedCoreId: string | null,
  mode: OverviewMode = "full",
): Layout {
  return focusedCoreId ? focusLayout(focusedCoreId) : overviewLayout(mode);
}

/**
 * Blend two layouts.
 *
 * A wedge moves as a rigid body: only its start is snapped onto the nearest
 * branch, and its end is then carried along by its own interpolated width.
 * Aligning the two ends independently is wrong and was a real bug — switching
 * straight from one open core to another could put a wedge's start a full turn
 * from its end, silently adding 2pi to its width, and the wedge would balloon
 * out to swallow most of the wheel.
 */
export function lerpLayout(from: Layout, to: Layout, t: number): Layout {
  const out: Layout = new Map();
  for (const [id, a] of from) {
    const b = to.get(id);
    if (!b) {
      out.set(id, a);
      continue;
    }
    const start = alignAngle(b.startAngle, a.startAngle);
    const sweep = lerp(a.endAngle - a.startAngle, b.endAngle - b.startAngle, t);
    const at = lerp(a.startAngle, start, t);
    out.set(id, {
      id,
      startAngle: at,
      endAngle: at + sweep,
      innerRadius: lerp(a.innerRadius, b.innerRadius, t),
      outerRadius: lerp(a.outerRadius, b.outerRadius, t),
      opacity: lerp(a.opacity, b.opacity, t),
    });
  }
  return out;
}

export const WHEEL_HUB_RADIUS = HUB;

/**
 * Layout radii are fractions of the wheel, so they survive any screen size.
 * They have to be scaled to real units before they can be drawn — forgetting
 * that renders the whole wheel as a half-pixel dot, so it has its own test.
 */
export function scaleWedge(wedge: WedgeLayout, radius: number): WedgeLayout {
  return {
    ...wedge,
    innerRadius: wedge.innerRadius * radius,
    outerRadius: wedge.outerRadius * radius,
  };
}
