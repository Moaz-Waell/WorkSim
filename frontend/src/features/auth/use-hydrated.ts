"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** False in the HTML of the server and until React runs the page. */
export const useHydrated = (): boolean =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
