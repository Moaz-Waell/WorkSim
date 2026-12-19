"use client";

import type { ReactNode } from "react";

import { Tooltip } from "@/components/ui/tooltip";
import { en } from "@/content/strings/en";
import { navRailStore } from "@/lib/nav-rail";

import { useRailCollapsed } from "./use-rail-collapsed";

/** Collapses the rail to icons. The choice is kept (UI-07). */
export function RailToggle({ icon }: { icon: ReactNode }) {
  const collapsed = useRailCollapsed();
  const label = en[collapsed ? "nav.expand" : "nav.collapse"];
  return (
    <Tooltip label={collapsed ? label : undefined} side="right">
      <button
        type="button"
        aria-describedby={undefined}
        onClick={() => {
          const next = collapsed ? "expanded" : "collapsed";
          document.documentElement.dataset.navRail = next;
          navRailStore.set(next);
        }}
        className="flex h-10 w-10 items-center gap-3 rounded-sm px-2.5 text-left text-ink-muted hover:bg-surface-sunken hover:text-ink active:bg-primary-soft max-md:hidden rail-open:w-full"
      >
        <span aria-hidden className="inline-flex shrink-0 [&>svg]:size-5">
          {icon}
        </span>
        <span className="sr-only rail-open:not-sr-only">{label}</span>
      </button>
    </Tooltip>
  );
}
