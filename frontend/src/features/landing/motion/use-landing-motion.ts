"use client";

import { useSyncExternalStore } from "react";

import { useReducedMotion } from "@/lib/theme/use-reduced-motion";

import { canShowScene, readDevice } from "./capabilities";

function onLoad(listener: () => void) {
  window.addEventListener("load", listener);
  return () => window.removeEventListener("load", listener);
}

function onResize(listener: () => void) {
  window.addEventListener("resize", listener);
  return () => window.removeEventListener("resize", listener);
}

function onLayout(listener: () => void) {
  const stopResize = onResize(listener);
  document.fonts.addEventListener("loadingdone", listener);
  return () => {
    stopResize();
    document.fonts.removeEventListener("loadingdone", listener);
  };
}

/**
 * True once the page has loaded, if motion is allowed. It is false on the server and while
 * React hydrates, when `useReducedMotion` does not know the setting yet: nothing may ask for
 * GSAP or three.js before that.
 */
export function useMotionAllowed(): boolean {
  const reduced = useReducedMotion();
  const loaded = useSyncExternalStore(
    onLoad,
    () => document.readyState === "complete",
    () => false,
  );
  return loaded && !reduced;
}

export function useSceneAllowed(): boolean {
  const motion = useMotionAllowed();
  return useSyncExternalStore(
    onResize,
    () => canShowScene({ motion, width: window.innerWidth, ...readDevice() }),
    () => false,
  );
}

/** Asks `fits` again when the window or the fonts change. */
export function useFits(fits: () => boolean): boolean {
  return useSyncExternalStore(onLayout, fits, () => false);
}
