"use client";

import { useRef } from "react";

import { EmptyState } from "@/components/patterns/empty-state";
import { Skeleton } from "@/components/patterns/skeleton";
import { Button } from "@/components/ui/button";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import { BlankCatalog } from "@/design/illustrations/blank-catalog";
import { EmptyTable } from "@/design/illustrations/empty-table";
import { useCatalog } from "@/lib/api/query/use-catalog";
import { useShownError } from "@/lib/api/query/use-shown-error";

import { CatalogError } from "./catalog-error";
import { FilterBar } from "./catalog-filters";
import { CatalogResults } from "./catalog-results";
import { toCatalogFilter } from "./filter-params";
import { useCatalogFilters } from "./use-catalog-filters";

const countOf = (count: number) =>
  count === 1
    ? en["catalog.count.one"]
    : format(en["catalog.count.other"], { count });

/** S-21: the published simulations, with filters that the address holds (UC-09). */
export function CatalogScreen() {
  // Without a filter: it gives the domains, and tells "no match" from "nothing published".
  const all = useCatalog();
  const domains = [
    ...new Set(all.data?.map(({ businessDomain }) => businessDomain)),
  ].sort();
  const { filters, text, change, search, clear } = useCatalogFilters(domains);
  const searchField = useRef<HTMLInputElement>(null);
  // An unknown domain is only known as such once the full list is there.
  const results = useCatalog(toCatalogFilter(filters), {
    enabled: all.data !== undefined,
  });

  const failed = all.data ? results : all;
  const error = useShownError(failed);
  const entries = all.data && results.data;

  if (all.data?.length === 0) {
    return (
      <EmptyState
        variant="page"
        illustration={<EmptyTable />}
        message={en["catalog.nonePublished"]}
        headingLevel={2}
      />
    );
  }
  return (
    <>
      {all.data && (
        <FilterBar
          filters={filters}
          text={text}
          searchRef={searchField}
          domains={domains}
          onChange={change}
          onSearch={search}
        />
      )}
      <div className="grid gap-4">
        {/* There from the start, so that each new count is announced. */}
        <p role="status" className="type-body-strong empty:hidden">
          {entries && countOf(entries.length)}
        </p>
        {error ? (
          <CatalogError
            error={error}
            retrying={failed.isFetching}
            onRetry={() => void failed.refetch()}
          />
        ) : !entries ? (
          <Skeleton
            variant="card"
            count={6}
            className="lg:[&>div>div]:grid-cols-2 xl:[&>div>div]:grid-cols-3"
          />
        ) : entries.length > 0 ? (
          <CatalogResults entries={entries} />
        ) : (
          <EmptyState
            illustration={<BlankCatalog />}
            message={en["catalog.noMatch"]}
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  // The button goes away, and the focus must not go with it.
                  searchField.current?.focus();
                  clear();
                }}
              >
                {en["catalog.clearFilters"]}
              </Button>
            }
          />
        )}
      </div>
    </>
  );
}
