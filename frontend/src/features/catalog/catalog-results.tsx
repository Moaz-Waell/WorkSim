"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";

import { en } from "@/content/strings/en";
import type { CatalogEntry } from "@/lib/api/contracts";
import { useReducedMotion } from "@/lib/theme/use-reduced-motion";

import { CatalogCard } from "./catalog-card";
import type { MovingListProps } from "./moving-list";

let MovingList: ComponentType<MovingListProps> | undefined;

/**
 * The cards of the current filter. Motion is not part of the first load: the list that moves
 * takes over when its code is there, and never under reduced motion.
 */
export function CatalogResults({ entries }: { entries: CatalogEntry[] }) {
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(MovingList !== undefined);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (reduced || ready) return;
    let gone = false;
    import("./moving-list").then(
      (module) => {
        MovingList = module.default;
        // The change replaces the cards. One that has the focus must not lose it.
        if (!gone && !list.current?.contains(document.activeElement)) {
          setReady(true);
        }
      },
      // Without it the cards jump to their place.
      () => {},
    );
    return () => {
      gone = true;
    };
  }, [reduced, ready]);

  const props = {
    "aria-label": en["catalog.results"],
    className: "grid gap-4 lg:grid-cols-2 xl:grid-cols-3",
  };
  const items = entries.map((entry) => ({
    id: entry.id,
    content: <CatalogCard entry={entry} />,
  }));
  if (MovingList && ready && !reduced) {
    return <MovingList {...props} items={items} />;
  }
  return (
    <ul ref={list} {...props}>
      {items.map(({ id, content }) => (
        <li key={id}>{content}</li>
      ))}
    </ul>
  );
}
