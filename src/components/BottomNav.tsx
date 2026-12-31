import { NavLink, useLocation } from "react-router-dom";

const ICONS: Record<string, string> = {
  Wheel: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm0-6v6m0 6v6M3 12h6m6 0h6",
  History: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4.5V12l3 2",
  Summary: "M5 4h14v16H5zM9 9h6M9 13h6M9 17h3",
  Settings: "M4 7h9m4 0h3M4 17h3m4 0h9M15 5v4M9 15v4",
};

const TABS = [
  { to: "/", label: "Wheel", end: true },
  { to: "/history", label: "History", end: false },
  { to: "/summary", label: "Summary", end: false },
  { to: "/settings", label: "Settings", end: false },
];

export function BottomNav() {
  // An open feeling lives at /c/…, which is still the wheel.
  const onOpenCore = useLocation().pathname.startsWith("/c/");
  return (
    <nav
      className="shrink-0 border-t border-[var(--color-line)] lg:w-24 lg:border-t-0 lg:border-r bg-[var(--color-surface)]"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex w-full max-w-lg lg:flex-col lg:gap-1 lg:p-2">
        {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            [
              "flex min-h-15 flex-1 flex-col lg:min-h-18 lg:flex-none lg:rounded-xl items-center justify-center gap-1 text-xs font-medium",
              isActive || (tab.to === "/" && onOpenCore)
                ? "text-[var(--color-accent)] lg:bg-[var(--color-accent-soft)]"
                : "text-[var(--color-ink-soft)] lg:hover:bg-[var(--color-ground)]",
            ].join(" ")
          }
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d={ICONS[tab.label]} />
          </svg>
          {tab.label}
        </NavLink>
        ))}
      </div>
    </nav>
  );
}
