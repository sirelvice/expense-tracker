import { describe, expect, it } from "vitest";
import { runInNewContext } from "node:vm";
import { resolveTheme, THEME_SCRIPT } from "../lib/theme";

describe("theme preferences", () => {
  it("follows the device when no valid choice exists", () => {
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme("invalid", false)).toBe("light");
  });
  it("respects a saved choice over the device preference", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
  it("applies the saved theme before hydration", () => {
    let dark = false;
    runInNewContext(THEME_SCRIPT, {
      localStorage: { getItem: () => "dark" },
      matchMedia: () => ({ matches: false }),
      document: {
        documentElement: {
          classList: {
            toggle: (_: string, value: boolean) => {
              dark = value;
            },
          },
        },
      },
    });
    expect(dark).toBe(true);
  });
  it("still applies the device theme if storage is blocked", () => {
    let dark = false;
    runInNewContext(THEME_SCRIPT, {
      localStorage: {
        getItem: () => {
          throw new Error("Blocked");
        },
      },
      matchMedia: () => ({ matches: true }),
      document: {
        documentElement: {
          classList: {
            toggle: (_: string, value: boolean) => {
              dark = value;
            },
          },
        },
      },
    });
    expect(dark).toBe(true);
  });
});
