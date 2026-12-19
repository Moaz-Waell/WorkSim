import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown";
import { CaretUpDownIcon } from "@phosphor-icons/react/dist/ssr/CaretUpDown";
import { CaretUpIcon } from "@phosphor-icons/react/dist/ssr/CaretUp";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import type { ComponentProps, ReactNode } from "react";

import { en } from "@/content/strings/en";
import { z } from "@/design/z";
import { cn } from "@/lib/utils";

import { Button } from "./button";

interface TableProps extends ComponentProps<"table"> {
  /** Names the table and its scroll area for screen readers. */
  caption: string;
  density?: "dense" | "comfortable";
  /** For the scroll area; set a height here to make the header stick. */
  containerClassName?: string;
}

export function Table({
  caption,
  density = "comfortable",
  containerClassName,
  className,
  children,
  ...props
}: TableProps) {
  return (
    <div
      role="region"
      aria-label={caption}
      // The keyboard can scroll the area only when it can be focused.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className={cn(
        "overflow-auto rounded-md border border-line-strong bg-surface",
        containerClassName,
      )}
    >
      <table
        {...props}
        data-density={density}
        // Separate borders, because collapsed ones do not move with a sticky header.
        className={cn(
          "group/table w-full border-separate border-spacing-0 text-left",
          className,
        )}
      >
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function TableRow({
  selected,
  className,
  ...props
}: ComponentProps<"tr"> & {
  /** Pair it with a checkbox: the tint alone does not say "selected". */
  selected?: boolean;
}) {
  return (
    <tr
      {...props}
      data-selected={selected || undefined}
      className={cn(
        "hover:bg-surface-sunken data-selected:bg-primary-soft",
        className,
      )}
    />
  );
}

const headerCell =
  "type-label sticky top-0 border-b border-line-strong bg-surface-sunken text-left text-ink-muted";

export function TableHeader({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      scope="col"
      {...props}
      style={{ zIndex: z.sticky }}
      className={cn(headerCell, "h-9 px-3", className)}
    />
  );
}

type SortOrder = "ascending" | "descending" | "none";

const SORT_ICONS = {
  ascending: CaretUpIcon,
  descending: CaretDownIcon,
  none: CaretUpDownIcon,
};

interface SortableHeaderProps {
  sort: SortOrder;
  /** Called with the order to change to. */
  onSort: (next: "ascending" | "descending") => void;
  children: ReactNode;
  "data-force"?: string;
}

export function SortableHeader({
  sort,
  onSort,
  children,
  "data-force": force,
}: SortableHeaderProps) {
  const Icon = SORT_ICONS[sort];
  return (
    <th
      scope="col"
      aria-sort={sort}
      style={{ zIndex: z.sticky }}
      className={cn(headerCell, "h-9 px-1")}
    >
      <button
        type="button"
        data-force={force}
        onClick={() =>
          onSort(sort === "ascending" ? "descending" : "ascending")
        }
        className={cn(
          "inline-flex h-7 items-center gap-1 rounded-sm px-2 uppercase hover:bg-surface hover:text-ink active:bg-primary-soft active:text-primary-soft-fg",
          sort !== "none" && "text-ink",
        )}
      >
        {children}
        <Icon size={14} weight="bold" aria-hidden />
      </button>
    </th>
  );
}

export function TableCell({
  numeric,
  className,
  ...props
}: ComponentProps<"td"> & { numeric?: boolean }) {
  return (
    <td
      {...props}
      className={cn(
        "h-11 border-b border-line px-3 group-data-[density=dense]/table:h-8",
        numeric && "text-right tabular-nums",
        className,
      )}
    />
  );
}

/** Says what would be here, with one next step. */
export function TableEmptyRow({
  columns,
  children,
  action,
}: {
  columns: number;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <tr>
      <td colSpan={columns} className="px-3 py-8 text-center text-ink-muted">
        {children}
        {action && <div className="mt-3">{action}</div>}
      </td>
    </tr>
  );
}

export function TableErrorRow({
  columns,
  children,
  onRetry,
}: {
  columns: number;
  /** "{What happened}. {What to do}." (§2.10) */
  children: ReactNode;
  onRetry: () => void;
}) {
  return (
    <tr>
      <td colSpan={columns} className="px-3 py-8 text-center">
        <p
          role="alert"
          className="mx-auto flex items-center justify-center gap-1.5 text-danger"
        >
          <WarningCircleIcon size={16} aria-hidden className="shrink-0" />
          {children}
        </p>
        <div className="mt-3">
          <Button variant="secondary" onClick={onRetry}>
            {en["action.tryAgain"]}
          </Button>
        </div>
      </td>
    </tr>
  );
}
