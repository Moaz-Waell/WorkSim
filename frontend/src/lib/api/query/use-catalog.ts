"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { CatalogFilter } from "../contracts";

import { queryKeys } from "./keys";
import { useApi } from "./query-provider";

/**
 * The published simulations (FR-12). While the answer for a new filter is on its way, the
 * last one stays, so nothing flashes between two filters.
 */
export function useCatalog(
  filter: CatalogFilter = {},
  { enabled = true }: { enabled?: boolean } = {},
) {
  const { enrollment } = useApi();
  return useQuery({
    queryKey: queryKeys.enrollment.catalog(filter),
    queryFn: () => enrollment.catalog(filter),
    placeholderData: keepPreviousData,
    enabled,
  });
}
