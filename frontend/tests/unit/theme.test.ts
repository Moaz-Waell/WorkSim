import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createPreferenceStore,
  type PreferencePersistence,
} from "@/lib/theme/preference-store";
import {
  connectTheme,
  REDUCE_MOTION_KEY,
  reduceMotionStore,
  THEME_KEY,
  themeStore,
} from "@/lib/theme/theme";
import { switchTheme } from "@/lib/theme/theme-choice";
import { themeScript } from "@/lib/theme/theme-script";

import { installMatchMedia } from "../support/media";

const DARK = "(prefers-color-scheme: dark)";
const REDUCE = "(prefers-reduced-motion: reduce)";
const root = document.documentElement;

function rootState() {
  return {
    theme: [...root.classList].filter((c) => c === "light" || c === "dark"),
    source: root.dataset.themeSource,
    reduceMotion: root.dataset.reduceMotion,
  };
}

beforeEach(() => {
  localStorage.clear();
  root.className = "font-variables";
  delete root.dataset.themeSource;
  delete root.dataset.reduceMotion;
});

describe("preference store", () => {
  const memory = (): PreferencePersistence<string> & { saved: string[] } => {
    const saved: string[] = [];
    return { saved, load: () => "a", save: (value) => void saved.push(value) };
  };

  it("loads through the persistence it is given and saves changes to it", () => {
    const persistence = memory();
    const store = createPreferenceStore(persistence);
    const listener = vi.fn();
    store.subscribe(listener);

    expect(store.get()).toBe("a");
    store.set("b");

    expect(store.get()).toBe("b");
    expect(persistence.saved).toEqual(["b"]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("does not save or notify when the value is unchanged", () => {
    const persistence = memory();
    const store = createPreferenceStore(persistence);
    store.set("a");
    expect(persistence.saved).toEqual([]);
  });
});

describe("theme script (before first paint)", () => {
  const run = () => new Function(themeScript)();

  it.each([
    [null, false, "light", "system"],
    [null, true, "dark", "system"],
    ["system", true, "dark", "system"],
    ["light", true, "light", "account"],
    ["dark", false, "dark", "account"],
    ["sepia", true, "dark", "system"],
  ])("stored %s with OS dark=%s gives %s (%s)", (stored, os, theme, source) => {
    installMatchMedia({ [DARK]: os });
    if (stored) localStorage.setItem(THEME_KEY, stored);
    run();
    expect(rootState()).toMatchObject({ theme: [theme], source });
    expect(root.classList).toContain("font-variables");
  });

  it.each([
    [null, "system"],
    ["system", "system"],
    ["always", "always"],
    ["nonsense", "system"],
    // Values saved before the setting had two options.
    ["off", "system"],
    ["on", "always"],
  ])("stored reduce-motion %s is applied as %s", (stored, expected) => {
    installMatchMedia();
    if (stored) localStorage.setItem(REDUCE_MOTION_KEY, stored);
    run();
    expect(rootState().reduceMotion).toBe(expected);
  });

  it.each([
    ["off", "system"],
    ["on", "always"],
  ])("rewrites the old reduce-motion value %s to %s", (old, migrated) => {
    installMatchMedia();
    localStorage.setItem(REDUCE_MOTION_KEY, old);
    run();
    expect(localStorage.getItem(REDUCE_MOTION_KEY)).toBe(migrated);
  });

  it("falls back to the OS when storage is blocked", () => {
    installMatchMedia({ [DARK]: true });
    const blocked = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new DOMException("denied", "SecurityError");
      });
    run();
    blocked.mockRestore();
    expect(rootState()).toMatchObject({ theme: ["dark"], source: "system" });
  });
});

describe("theme on the document", () => {
  let disconnect: () => void;
  let media: ReturnType<typeof installMatchMedia>;
  const start = vi.fn((update: () => void) => {
    update();
    const done = Promise.resolve();
    return { ready: new Promise(() => {}), finished: done };
  });

  beforeEach(() => {
    media = installMatchMedia();
    start.mockClear();
    Object.assign(document, { startViewTransition: start });
    themeStore.set("system");
    reduceMotionStore.set("system");
    disconnect = connectTheme();
  });

  afterEach(() => disconnect());

  it("follows the OS live while the choice is System", () => {
    media.set(DARK, true);
    expect(rootState()).toMatchObject({ theme: ["dark"], source: "system" });
    media.set(DARK, false);
    expect(rootState().theme).toEqual(["light"]);
  });

  it("ignores the OS once a theme is chosen", () => {
    themeStore.set("light");
    media.set(DARK, true);
    expect(rootState()).toMatchObject({ theme: ["light"], source: "account" });
    expect(localStorage.getItem(THEME_KEY)).toBe("light");
  });

  it("applies a change made in another tab", () => {
    localStorage.setItem(THEME_KEY, "dark");
    window.dispatchEvent(new StorageEvent("storage", { key: THEME_KEY }));
    expect(rootState()).toMatchObject({ theme: ["dark"], source: "account" });
  });

  it("reveals the new theme from the toggle", () => {
    switchTheme("dark", { x: 10, y: 10 });
    expect(start).toHaveBeenCalledTimes(1);
    expect(rootState().theme).toEqual(["dark"]);
  });

  it("starts no transition when the visible theme stays the same", () => {
    switchTheme("light", { x: 10, y: 10 });
    expect(start).not.toHaveBeenCalled();
    expect(rootState()).toMatchObject({ theme: ["light"], source: "account" });
  });

  it.each([
    ["the OS asks for reduced motion", true, "system"],
    ["the setting is Always reduce", false, "always"],
    ["both ask for it", true, "always"],
  ] as const)("switches instantly when %s", (_, os, setting) => {
    media.set(REDUCE, os);
    reduceMotionStore.set(setting);
    switchTheme("dark", { x: 10, y: 10 });
    expect(start).not.toHaveBeenCalled();
    expect(rootState()).toMatchObject({
      theme: ["dark"],
      reduceMotion: setting,
    });
  });

  it("crossfades where view transitions are missing", () => {
    vi.useFakeTimers();
    Object.assign(document, { startViewTransition: undefined });
    switchTheme("dark", { x: 10, y: 10 });
    expect(rootState().theme).toEqual(["dark"]);
    expect(root.hasAttribute("data-theme-crossfade")).toBe(true);
    vi.advanceTimersByTime(280);
    expect(root.hasAttribute("data-theme-crossfade")).toBe(false);
    vi.useRealTimers();
  });
});
