export type Theme = "light" | "dark";
export const THEME_KEY = "spendwise_theme";

export function resolveTheme(
  saved: string | null,
  prefersDark: boolean,
): Theme {
  return saved === "light" || saved === "dark"
    ? saved
    : prefersDark
      ? "dark"
      : "light";
}

// Runs before first paint. A blocked storage API still allows the device theme.
export const THEME_SCRIPT = `(() => {
  let saved = null;
  try { saved = localStorage.getItem("${THEME_KEY}"); } catch {}
  const dark = saved === "dark" || (saved !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
})();`;
