import type { UiTheme } from "@/lib/api/contracts";

import {
  createPreferenceStore,
  localStoragePersistence,
} from "./preference-store";
import { REDUCE_MOTION_KEY, THEME_KEY } from "./theme-script";

export { REDUCE_MOTION_KEY, THEME_KEY };

/** "Match system" or "Always reduce". Neither can switch off an OS reduce preference. */
export type ReduceMotion = "system" | "always";

/** In the order the toggle cycles through. */
export const THEME_CHOICES = [
  "system",
  "light",
  "dark",
] as const satisfies readonly UiTheme[];

export const themeStore = createPreferenceStore<UiTheme>(
  localStoragePersistence<UiTheme>(THEME_KEY, THEME_CHOICES),
);

export const reduceMotionStore = createPreferenceStore<ReduceMotion>(
  localStoragePersistence<ReduceMotion>(REDUCE_MOTION_KEY, [
    "system",
    "always",
  ]),
);

const darkQuery = () => matchMedia("(prefers-color-scheme: dark)");

const reduceQuery = () => matchMedia("(prefers-reduced-motion: reduce)");

export function prefersReducedMotion(): boolean {
  return reduceMotionStore.get() === "always" || reduceQuery().matches;
}

/** Reports changes of the OS preference and of the setting. Returns a cleanup. */
export function onReducedMotionChange(listener: () => void): () => void {
  const query = reduceQuery();
  query.addEventListener("change", listener);
  const stopSetting = reduceMotionStore.subscribe(listener);
  return () => {
    query.removeEventListener("change", listener);
    stopSetting();
  };
}

function resolvedTheme(): "light" | "dark" {
  const choice = themeStore.get();
  if (choice !== "system") return choice;
  return darkQuery().matches ? "dark" : "light";
}

function applyTheme(): void {
  const root = document.documentElement;
  const theme = resolvedTheme();
  root.classList.remove(theme === "dark" ? "light" : "dark");
  root.classList.add(theme);
  root.dataset.themeSource =
    themeStore.get() === "system" ? "system" : "account";
}

function applyReduceMotion(): void {
  document.documentElement.dataset.reduceMotion = reduceMotionStore.get();
}

/** Set only while `showTheme` runs: that change is animated, all others are instant. */
let reveal: ((apply: () => void) => void) | null = null;

function onThemeChange(): void {
  const visibleChange =
    !document.documentElement.classList.contains(resolvedTheme());
  if (reveal && visibleChange && !prefersReducedMotion()) {
    reveal(applyTheme);
  } else {
    applyTheme();
  }
}

/** Keeps <html> in step with the stored choice and the OS. Returns a cleanup. */
export function connectTheme(): () => void {
  const query = darkQuery();
  applyTheme();
  applyReduceMotion();
  query.addEventListener("change", applyTheme);
  const stopTheme = themeStore.subscribe(onThemeChange);
  const stopMotion = reduceMotionStore.subscribe(applyReduceMotion);
  return () => {
    query.removeEventListener("change", applyTheme);
    stopTheme();
    stopMotion();
  };
}

/** Sets the theme, and lets `animate` apply it when the page changes visibly. */
export function showTheme(
  choice: UiTheme,
  animate: (apply: () => void) => void,
): void {
  reveal = animate;
  try {
    themeStore.set(choice);
  } finally {
    reveal = null;
  }
}
