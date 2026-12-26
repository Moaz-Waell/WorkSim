"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  NO_FILTERS,
  readFilters,
  toSearch,
  type CatalogFilters,
} from "./filter-params";

const SEARCH_DELAY = 200;

/**
 * The filters live in the address (R3). A change replaces the history entry, so Back leaves
 * the catalog. Next.js follows `replaceState`, and nothing is asked from its server.
 */
export function useCatalogFilters(domains: readonly string[]) {
  const params = useSearchParams();
  const filters = readFilters(params, domains);
  /** What the search field shows, a little ahead of the address. */
  const [text, setText] = useState(filters.search);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const change = (part: Partial<CatalogFilters>) => {
    // From the address itself: another filter may have changed since the last drawing.
    const now = readFilters(new URLSearchParams(location.search), domains);
    const search = toSearch({ ...now, ...part });
    history.replaceState(null, "", `${location.pathname}${search}`);
  };

  return {
    filters,
    text,
    change,
    search(next: string) {
      setText(next);
      clearTimeout(timer.current);
      timer.current = setTimeout(
        () => change({ search: next.trim() }),
        SEARCH_DELAY,
      );
    },
    clear() {
      clearTimeout(timer.current);
      setText("");
      change({ track: undefined, ...NO_FILTERS });
    },
  };
}
