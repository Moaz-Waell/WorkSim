import { cssEase, duration, ease } from "@/design/motion";
import type { UiTheme, UserId } from "@/lib/api/contracts";

import {
  createPreferenceStore,
  localStoragePersistence,
} from "./preference-store";
import { REDUCE_MOTION_KEY, THEME_KEY } from "./theme-script";

export { REDUCE_MOTION_KEY, THEME_KEY };

/** "Match system" or "Always reduce". Neither can switch off an OS reduce preference. */
export type ReduceMotion = "system" | "always";

interface Point {
  x: number;
  y: number;
}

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

const PENDING_KEY = "worksim.theme.pending";

/**
 * The user whose last choice the account has not saved yet: it was made a moment ago, or
 * offline. Only a choice made while signed in is ever pending, and it does not outlive the
 * session, so at sign-in the account always wins.
 */
export const themePending = {
  get(): UserId | null {
    try {
      return localStorage.getItem(PENDING_KEY);
    } catch {
      return null;
    }
  },
  set(user: UserId): void {
    try {
      localStorage.setItem(PENDING_KEY, user);
    } catch {
      // Storage is blocked: the choice lasts for the visit.
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(PENDING_KEY);
    } catch {
      // Nothing was stored.
    }
  },
};

const choiceListeners = new Set<() => void>();

/**
 * Reports a choice made in this tab, and not a change that comes from the account, the OS or
 * another tab. Signed out nobody listens, so that choice stays on the device.
 */
export function onThemeChoice(listener: () => void): () => void {
  choiceListeners.add(listener);
  return () => void choiceListeners.delete(listener);
}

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

/** Set only while `switchTheme` runs: that change is animated, all others are instant. */
let revealFrom: Point | null = null;

function onThemeChange(): void {
  const visibleChange =
    !document.documentElement.classList.contains(resolvedTheme());
  if (revealFrom && visibleChange && !prefersReducedMotion()) {
    animateSwitch(revealFrom);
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

/** Saves the choice and shows it with a circular reveal that grows from `origin`. */
export function switchTheme(choice: UiTheme, origin: Point): void {
  revealFrom = origin;
  try {
    themeStore.set(choice);
  } finally {
    revealFrom = null;
  }
  choiceListeners.forEach((listener) => listener());
}

let crossfadeTimer: ReturnType<typeof setTimeout> | undefined;

function animateSwitch({ x, y }: Point): void {
  const root = document.documentElement;

  // Missing in Firefox before 144 and Safari before 18.
  if (!document.startViewTransition) {
    clearTimeout(crossfadeTimer);
    root.toggleAttribute("data-theme-crossfade", true);
    applyTheme();
    crossfadeTimer = setTimeout(
      () => root.removeAttribute("data-theme-crossfade"),
      duration.moderate,
    );
    return;
  }

  const radius = Math.hypot(
    Math.max(x, innerWidth - x),
    Math.max(y, innerHeight - y),
  );
  document.startViewTransition(applyTheme).ready.then(
    () => {
      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: duration.moderate,
          easing: cssEase(ease.standard),
          pseudoElement: "::view-transition-new(root)",
        },
      );
    },
    () => {
      // Skipped, for example by a second click or a hidden tab. The theme is still applied.
    },
  );
}
