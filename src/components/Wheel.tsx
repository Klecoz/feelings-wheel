import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { EMOTIONS } from "../data/emotions";
import { midAngle, polar, roundedWedge } from "../lib/geometry";
import {
  computeLayout,
  lerpLayout,
  scaleWedge,
  WHEEL_HUB_RADIUS,
  type Layout,
  type OverviewMode,
} from "../lib/layout";
import { labelStylesFor, labelLines, labelRotation, type LabelStyle } from "../lib/labels";
import { Wedge } from "./Wedge";

const SIZE = 400;
const CENTRE = SIZE / 2;
const RADIUS = 197;
const DURATION = 460;

export interface WheelProps {
  focusedCoreId: string | null;
  /** How much the resting screen shows. Only affects the unfocused wheel. */
  overviewMode: OverviewMode;
  selectedIds: string[];
  onFocus: (coreId: string | null) => void;
  onPick: (id: string) => void;
}

// Quick to start, long to settle.
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

const prefersReducedMotion = () =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Wheel({
  focusedCoreId,
  overviewMode,
  selectedIds,
  onFocus,
  onPick,
}: WheelProps) {
  const paths = useRef(new Map<string, SVGPathElement>());
  const labels = useRef(new Map<string, SVGGElement>());
  const texts = useRef(new Map<string, SVGTextElement>());

  const current = useRef<Layout>(computeLayout(focusedCoreId, overviewMode));
  const frame = useRef<number | null>(null);
  const styles = useRef<Map<string, LabelStyle>>(new Map());

  const lines = useMemo(
    () => new Map(EMOTIONS.map((n) => [n.id, labelLines(n.label)])),
    [],
  );

  /** Writes a layout onto the DOM. The tween's only side effect. */
  const paint = useCallback((layout: Layout) => {
    for (const [id, wedge] of layout) {
      const path = paths.current.get(id);
      if (path) {
        const shape = roundedWedge(CENTRE, CENTRE, scaleWedge(wedge, RADIUS));
        path.setAttribute("d", shape.d);
        path.setAttribute("stroke-width", String(shape.stroke));
        // Collapsed wedges must not swallow taps meant for what is beneath.
        path.style.pointerEvents = wedge.opacity < 0.05 ? "none" : "auto";
      }
      const label = labels.current.get(id);
      if (label) {
        const angle = midAngle(wedge);
        const at = polar(
          CENTRE,
          CENTRE,
          ((wedge.innerRadius + wedge.outerRadius) / 2) * RADIUS,
          angle,
        );
        const style = styles.current.get(id);
        const orientation = style?.orientation ?? "radial";
        label.setAttribute(
          "transform",
          `translate(${at.x.toFixed(2)} ${at.y.toFixed(2)}) rotate(${labelRotation(angle, orientation).toFixed(2)})`,
        );
        label.setAttribute("opacity", style?.hidden ? "0" : wedge.opacity.toFixed(3));
      }
    }
  }, []);

  /**
   * Type is sized from the destination layout and left alone while the wheel
   * moves. Recomputing it every frame makes the words visibly shimmer, and the
   * opacity fade hides any overhang in transit.
   */
  const sizeText = useCallback(
    (layout: Layout, focused: string | null) => {
      styles.current = labelStylesFor(layout, focused, RADIUS, lines);
      for (const [id, style] of styles.current) {
        texts.current.get(id)?.setAttribute("font-size", style.fontSize.toFixed(2));
      }
    },
    [lines],
  );

  useEffect(() => {
    const to = computeLayout(focusedCoreId, overviewMode);
    sizeText(to, focusedCoreId);

    if (prefersReducedMotion()) {
      current.current = to;
      paint(to);
      return;
    }

    // Start from wherever the wheel actually is, so interrupting a zoom
    // half-way redirects it instead of snapping back.
    const from = new Map(current.current);
    const started = performance.now();
    if (frame.current !== null) cancelAnimationFrame(frame.current);

    const step = (now: number) => {
      const t = Math.min(1, (now - started) / DURATION);
      const blended = lerpLayout(from, to, easeOutQuart(t));
      current.current = blended;
      paint(blended);
      frame.current = t < 1 ? requestAnimationFrame(step) : null;
    };
    frame.current = requestAnimationFrame(step);

    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [focusedCoreId, overviewMode, paint, sizeText]);

  // Re-assert geometry after every render. React owns colour and stroke, but
  // not position — without this, selecting a word would reset the zoom.
  useLayoutEffect(() => {
    paint(current.current);
  });

  useLayoutEffect(() => {
    sizeText(computeLayout(focusedCoreId, overviewMode), focusedCoreId);
    // Only on mount: afterwards the effect above owns sizing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const registerPath = useCallback((id: string, el: SVGPathElement | null) => {
    if (el) paths.current.set(id, el);
    else paths.current.delete(id);
  }, []);
  const registerLabel = useCallback((id: string, el: SVGGElement | null) => {
    if (el) labels.current.set(id, el);
    else labels.current.delete(id);
  }, []);
  const registerText = useCallback((id: string, el: SVGTextElement | null) => {
    if (el) texts.current.set(id, el);
    else texts.current.delete(id);
  }, []);

  const handlePick = useCallback(
    (id: string) => {
      const node = EMOTIONS.find((n) => n.id === id)!;
      // Tapping a core is how you open it; tapping the one already open is how
      // you choose it as your word.
      if (node.ring === "core" && focusedCoreId !== node.id) {
        onFocus(node.id);
        return;
      }
      onPick(id);
    },
    [focusedCoreId, onFocus, onPick],
  );

  const focused = EMOTIONS.find((node) => node.id === focusedCoreId);

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="block h-full max-h-full overflow-visible w-full touch-manipulation select-none"
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label="Feelings wheel"
    >
      {EMOTIONS.map((node) => (
        <Wedge
          key={node.id}
          node={node}
          lines={lines.get(node.id)!}
          selected={selectedIds.includes(node.id)}
          onPick={handlePick}
          registerPath={registerPath}
          registerLabel={registerLabel}
          registerText={registerText}
        />
      ))}

      <circle
        cx={CENTRE}
        cy={CENTRE}
        r={RADIUS * WHEEL_HUB_RADIUS - 2}
        fill="var(--color-surface)"
        role={focused ? "button" : undefined}
        aria-label={focused ? `Close ${focused.label}` : undefined}
        style={{ cursor: focused ? "pointer" : "default" }}
        onClick={() => focused && onFocus(null)}
      />
      <g
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--color-ink)"
        style={{ pointerEvents: "none" }}
      >
        {focused ? (
          <>
            <path
              d={`M ${CENTRE + 3} ${CENTRE - 17} l -6 6 l 6 6`}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text x={CENTRE} y={CENTRE + 7} fontSize={11.5} fontWeight={700}>
              {focused.label}
            </text>
          </>
        ) : (
          <text x={CENTRE} y={CENTRE - 6} fontSize={10.5} fontWeight={600}>
            Tap a
            <tspan x={CENTRE} dy="1.2em">
              feeling
            </tspan>
          </text>
        )}
      </g>
    </svg>
  );
}
