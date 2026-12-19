"use client";

import { useSyncExternalStore } from "react";

import { navRailStore } from "@/lib/nav-rail";

const WIDE = "(min-width: 768px)";

function subscribe(listener: () => void) {
  const query = matchMedia(WIDE);
  query.addEventListener("change", listener);
  const stop = navRailStore.subscribe(listener);
  return () => {
    query.removeEventListener("change", listener);
    stop();
  };
}

/**
 * Whether the labels are hidden, so that a tooltip has to name the items. The look itself
 * comes from the `rail-open:` variant in globals.css, which needs no script.
 */
export const useRailCollapsed = () =>
  useSyncExternalStore(
    subscribe,
    () => navRailStore.get() === "collapsed" || !matchMedia(WIDE).matches,
    () => false,
  );
