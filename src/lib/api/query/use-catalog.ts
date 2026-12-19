"use client";

import { useQuery } from "@tanstack/react-query";

import type { CatalogFilter } from "../contracts";

import { queryKeys } from "./keys";
import { useApi } from "./query-provider";

/** The published simulations (FR-12). */
export function useCatalog(filter: CatalogFilter = {}) {
  const { enrollment } = useApi();
  return useQuery({
    queryKey: queryKeys.enrollment.catalog(filter),
    queryFn: () => enrollment.catalog(filter),
  });
}
