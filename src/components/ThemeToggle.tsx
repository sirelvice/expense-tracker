"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { resolveTheme, THEME_KEY, type Theme } from "../../lib/theme";

let sessionChoice: Theme | null = null;
const changeEvent = "spendwise-theme-change";

function snapshot(): Theme {
  let saved: string | null = sessionChoice;
  if (!saved) {
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch {}
  }
  return resolveTheme(
    saved,
    matchMedia("(prefers-color-scheme: dark)").matches,
  );
}

function apply() {
  document.documentElement.classList.toggle("dark", snapshot() === "dark");
}

function subscribe(notify: () => void) {
  const media = matchMedia("(prefers-color-scheme: dark)");
  const update = () => {
    apply();
    notify();
  };
  const storage = (event: StorageEvent) => {
    if (event.key === THEME_KEY || event.key === null) {
      sessionChoice = null;
      update();
    }
  };
  media.addEventListener("change", update);
  window.addEventListener("storage", storage);
  window.addEventListener(changeEvent, update);
  apply();
  return () => {
    media.removeEventListener("change", update);
    window.removeEventListener("storage", storage);
    window.removeEventListener(changeEvent, update);
  };
}

export default function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribe,
    snapshot,
    () => "light" as Theme,
  );
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      className="absolute right-0 top-0 rounded-lg p-3 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
      onClick={() => {
        sessionChoice = next;
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch {}
        window.dispatchEvent(new Event(changeEvent));
      }}
    >
      {theme === "dark" ? (
        <Sun size={18} aria-hidden="true" />
      ) : (
        <Moon size={18} aria-hidden="true" />
      )}
    </button>
  );
}
