import { memo } from "react";
import type { EmotionNode } from "../data/emotions";
import { fillFor, paletteFor, textFor } from "../data/colors";

/**
 * One wedge. Geometry is deliberately NOT a React prop — the wheel writes `d`,
 * `transform` and `font-size` straight onto these nodes during the zoom, so a
 * re-render for something unrelated (selecting a word) must not reset them.
 * Only the things that genuinely change with state live here.
 */

export interface WedgeProps {
  node: EmotionNode;
  lines: string[];
  selected: boolean;
  onPick: (id: string) => void;
  registerPath: (id: string, el: SVGPathElement | null) => void;
  registerLabel: (id: string, el: SVGGElement | null) => void;
  registerText: (id: string, el: SVGTextElement | null) => void;
}

function WedgeImpl({
  node,
  lines,
  selected,
  onPick,
  registerPath,
  registerLabel,
  registerText,
}: WedgeProps) {
  // A picked word takes its feeling's full color. A picked core already has it,
  // so it turns to ink instead.
  const isCore = node.ring === "core";
  const strong = paletteFor(node.coreId);
  const fill = !selected
    ? fillFor(node.coreId, node.ring)
    : isCore
      ? "var(--color-ink)"
      : strong.core;
  const text = !selected
    ? textFor(node.ring, node.coreId)
    : isCore
      ? "var(--color-surface)"
      : strong.on;
  return (
    <g
      className="wedge"
      style={{
        transform: selected && !isCore ? "scale(1.025)" : undefined,
        transformOrigin: "200px 200px",
        transition: "transform 260ms var(--ease-settle), scale 160ms var(--ease-settle)",
      }}
    >
      <path
        ref={(el) => registerPath(node.id, el)}
        data-emotion={node.id}
        fill={fill}
        stroke={fill}
        strokeLinejoin="round"
        style={{ cursor: "pointer", transition: "fill 160ms ease, stroke 160ms ease" }}
        onClick={() => onPick(node.id)}
      >
        <title>{`${node.label} — ${node.gloss}`}</title>
      </path>
      <g
        ref={(el) => registerLabel(node.id, el)}
        data-label={node.id}
        style={{ pointerEvents: "none" }}
      >
        <text
          ref={(el) => registerText(node.id, el)}
          textAnchor="middle"
          dominantBaseline="central"
          fill={text}
          fontWeight={isCore ? 700 : selected ? 600 : 500}
        >
          {lines.map((line, i) => (
            <tspan key={line + i} x={0} dy={i === 0 ? `${-0.55 * (lines.length - 1)}em` : "1.1em"}>
              {line}
            </tspan>
          ))}
        </text>
      </g>
    </g>
  );
}

export const Wedge = memo(WedgeImpl);
