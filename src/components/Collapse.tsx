import type { ReactNode } from "react";

/** Opens and closes to the natural height of whatever is inside. */
export function Collapse({
  open,
  onClosed,
  children,
}: {
  open: boolean;
  /** After the closing movement, for clearing out what was shown. */
  onClosed?: () => void;
  children: ReactNode;
}) {
  return (
    <div
      inert={!open}
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget && event.propertyName === "grid-template-rows" && !open)
          onClosed?.();
      }}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-(--ease-settle) ${
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      }`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
