import type { CatalogFilter, Difficulty, TrackType } from "@/lib/api/contracts";

export const TRACKS: readonly TrackType[] = ["frontend", "backend"];
export const DIFFICULTIES: readonly Difficulty[] = [
  "beginner",
  "intermediate",
  "advanced",
];

/** What the filter bar shows. The address holds it, so a view can be shared (UI-11). */
export interface CatalogFilters {
  track?: TrackType;
  difficulties: Difficulty[];
  domains: string[];
  search: string;
}

export const NO_FILTERS: CatalogFilters = {
  difficulties: [],
  domains: [],
  search: "",
};

/** The known values of a list like `beginner,advanced`, in the order of `known`. */
function chosen<T extends string>(
  value: string | null,
  known: readonly T[],
): T[] {
  const names = new Set<string>(value?.split(","));
  return known.filter((name) => names.has(name));
}

/** Unknown values are left out without an error (R3). `domains`: the ones that exist. */
export function readFilters(
  params: Pick<URLSearchParams, "get">,
  domains: readonly string[],
): CatalogFilters {
  const track = TRACKS.find((name) => name === params.get("track"));
  return {
    ...(track && { track }),
    difficulties: chosen(params.get("difficulty"), DIFFICULTIES),
    domains: chosen(params.get("domain"), domains),
    search: params.get("q")?.trim() ?? "",
  };
}

/** `?track=frontend&difficulty=beginner,advanced`, or nothing without a filter. */
export function toSearch({
  track,
  difficulties,
  domains,
  search,
}: CatalogFilters): string {
  // By hand: URLSearchParams would write each comma as "%2C".
  const list = (names: readonly string[]) =>
    names.map(encodeURIComponent).join(",");
  const parts = [
    track && `track=${track}`,
    difficulties.length > 0 && `difficulty=${list(difficulties)}`,
    domains.length > 0 && `domain=${list(domains)}`,
    search && `q=${encodeURIComponent(search)}`,
  ].filter(Boolean);
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

/** Without a filter it is `{}`, the key of the full list, so no second request goes out. */
export const toCatalogFilter = ({
  track,
  difficulties,
  domains,
  search,
}: CatalogFilters): CatalogFilter => ({
  ...(track && { track }),
  ...(difficulties.length > 0 && { difficulties }),
  ...(domains.length > 0 && { domains }),
  ...(search && { search }),
});
