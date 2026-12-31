/** How the app looks belongs to a device, so it lives outside the record. */
export type ThemeChoice = "system" | "light" | "dark";

/** index.html reads the same key before first paint, to avoid a white flash. */
const THEME_KEY = "feelings-wheel/theme";
const GROUND = { light: "#f5f5f7", dark: "#111214" };

export function loadTheme(): ThemeChoice {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    return raw === "light" || raw === "dark" ? raw : "system";
  } catch {
    return "system";
  }
}

const systemDark = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;

export function resolveTheme(choice: ThemeChoice, dark = systemDark()): "light" | "dark" {
  if (choice === "system") return dark ? "dark" : "light";
  return choice;
}

export function applyTheme(): void {
  const theme = resolveTheme(loadTheme());
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", GROUND[theme]);
}

export function setTheme(choice: ThemeChoice): void {
  try {
    if (choice === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch {
    // Not remembered, but nothing else depends on it.
  }
  applyTheme();
}

export function followSystemTheme(): void {
  applyTheme();
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
}
