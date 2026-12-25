"use client";

import * as m from "motion/react-m";
import type { ReactNode } from "react";

import { MotionScope } from "@/components/ui/motion-scope";
import { spring } from "@/design/motion";

export interface MovingListProps {
  /** For the `ul`. */
  className: string;
  "aria-label": string;
  items: { id: string; content: ReactNode }[];
}

/**
 * A list whose items move to their new place when others come or go. It loads on demand, and
 * gets its items ready made: with imports of its own, the shared scripts of every page grow.
 */
export default function MovingList({ items, ...list }: MovingListProps) {
  const shown = items.map(({ id }) => id).join();
  return (
    <MotionScope>
      <ul {...list}>
        {items.map(({ id, content }) => (
          <m.li
            key={id}
            layout="position"
            // Only another result moves them, not a layout shift elsewhere on the page.
            layoutDependency={shown}
            transition={spring.soft}
          >
            {content}
          </m.li>
        ))}
      </ul>
    </MotionScope>
  );
}
