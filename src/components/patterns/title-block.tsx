import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface TitleBlockField {
  label: string;
  value: ReactNode;
}

interface TitleBlockProps {
  /** The heading element, or the title that a Dialog passes to its header slot. */
  title: ReactNode;
  /** Facts from the record: id, revision, status, date. */
  fields?: TitleBlockField[];
  className?: string;
}

/** The header of a page or dialog, laid out like the title block of a drawing (§1.4). */
export function TitleBlock({ title, fields = [], className }: TitleBlockProps) {
  return (
    <div className={cn("grid min-w-0 gap-3", className)}>
      {title}
      {fields.length > 0 && (
        <dl className="flex flex-wrap overflow-hidden border border-line-strong">
          {fields.map(({ label, value }) => (
            // The outer edges of the cells are clipped, so a wrapped row keeps its rule.
            <div
              key={label}
              className="-mt-px -ml-px min-w-20 flex-auto border-t border-l border-line-strong px-3 py-1.5"
            >
              <dt className="type-label text-ink-muted">{label}</dt>
              <dd className="type-mono flex min-h-5 items-center text-ink">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
