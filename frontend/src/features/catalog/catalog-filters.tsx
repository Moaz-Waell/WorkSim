"use client";

import { useId, type ReactNode, type Ref } from "react";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { en } from "@/content/strings/en";
import type { Difficulty, TrackType } from "@/lib/api/contracts";

import { DIFFICULTIES, TRACKS, type CatalogFilters } from "./filter-params";

const ALL = "all";

function Choice({
  label,
  children,
}: {
  label: string;
  children: (labelId: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="grid content-start gap-1.5">
      <span id={id} className="type-body-strong">
        {label}
      </span>
      {children(id)}
    </div>
  );
}

interface FilterBarProps {
  filters: CatalogFilters;
  /** The text of the search field, which the filter follows after a moment. */
  text: string;
  searchRef: Ref<HTMLInputElement>;
  domains: string[];
  onChange: (part: Partial<CatalogFilters>) => void;
  onSearch: (text: string) => void;
}

/** Every choice is visible, because there are few of them (UI-17). */
export function FilterBar({
  filters,
  text,
  searchRef,
  domains,
  onChange,
  onSearch,
}: FilterBarProps) {
  return (
    <section
      aria-label={en["catalog.filters"]}
      className="flex flex-wrap gap-x-8 gap-y-4 border-y border-line-strong py-4"
    >
      <div className="w-64">
        <Field label={en["catalog.search"]}>
          <Input
            ref={searchRef}
            type="search"
            autoComplete="off"
            value={text}
            onChange={({ target }) => onSearch(target.value)}
          />
        </Field>
      </div>
      <Choice label={en["field.track"]}>
        {(labelId) => (
          <ToggleGroup
            type="single"
            aria-labelledby={labelId}
            value={filters.track ?? ALL}
            // Pressing the chosen one again gives "": it stays chosen.
            onValueChange={(value: string) => {
              if (!value) return;
              onChange({
                track: value === ALL ? undefined : (value as TrackType),
              });
            }}
          >
            <ToggleGroupItem value={ALL}>
              {en["catalog.allTracks"]}
            </ToggleGroupItem>
            {TRACKS.map((track) => (
              <ToggleGroupItem key={track} value={track}>
                {en[`track.${track}`]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
      </Choice>
      <Choice label={en["catalog.difficulty"]}>
        {(labelId) => (
          <ToggleGroup
            type="multiple"
            aria-labelledby={labelId}
            value={filters.difficulties}
            onValueChange={(value: string[]) =>
              onChange({ difficulties: value as Difficulty[] })
            }
          >
            {DIFFICULTIES.map((difficulty) => (
              <ToggleGroupItem key={difficulty} value={difficulty}>
                {en[`difficulty.${difficulty}`]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
      </Choice>
      <Choice label={en["catalog.domain"]}>
        {(labelId) => (
          <ToggleGroup
            type="multiple"
            aria-labelledby={labelId}
            value={filters.domains}
            onValueChange={(value: string[]) => onChange({ domains: value })}
          >
            {domains.map((domain) => (
              <ToggleGroupItem key={domain} value={domain}>
                {domain}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
      </Choice>
    </section>
  );
}
