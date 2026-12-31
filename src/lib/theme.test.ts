import { beforeEach, describe, expect, it } from "vitest";
import { loadTheme, resolveTheme, setTheme } from "./theme";

describe("theme", () => {
  beforeEach(() => localStorage.clear());
  it("follows the device unless told otherwise", () => {
    expect(loadTheme()).toBe("system");
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
  });
  it("remembers a choice, and forgets it on going back to the device", () => {
    setTheme("dark");
    expect(loadTheme()).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    setTheme("system");
    expect(loadTheme()).toBe("system");
  });
});
