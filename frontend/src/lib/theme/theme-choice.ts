import { cssEase, duration, ease } from "@/design/motion";
import type { UiTheme, UserId } from "@/lib/api/contracts";

import { showTheme } from "./theme";

interface Point {
  x: number;
  y: number;
}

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

/** Saves the choice and shows it with a circular reveal that grows from `origin`. */
export function switchTheme(choice: UiTheme, origin: Point): void {
  showTheme(choice, (apply) => animateSwitch(origin, apply));
  choiceListeners.forEach((listener) => listener());
}

let crossfadeTimer: ReturnType<typeof setTimeout> | undefined;

function animateSwitch({ x, y }: Point, apply: () => void): void {
  const root = document.documentElement;

  // Missing in Firefox before 144 and Safari before 18.
  if (!document.startViewTransition) {
    clearTimeout(crossfadeTimer);
    root.toggleAttribute("data-theme-crossfade", true);
    apply();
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
  document.startViewTransition(apply).ready.then(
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
