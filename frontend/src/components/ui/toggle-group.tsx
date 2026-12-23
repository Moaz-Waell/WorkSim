"use client";

import { ToggleGroup as Radix } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Name it with `aria-label` or `aria-labelledby`. Arrow keys move between the items. */
export function ToggleGroup({
  className,
  ...props
}: ComponentProps<typeof Radix.Root>) {
  return (
    <Radix.Root
      {...props}
      className={cn("inline-flex flex-wrap gap-1", className)}
    />
  );
}

interface ToggleGroupItemProps extends Omit<
  ComponentProps<typeof Radix.Item>,
  "aria-label"
> {
  /** The full name for screen readers when the text is short: "Monday" for "Mon". */
  label?: string;
}

/** A selected item has a 2 px border as well as the tint. */
export function ToggleGroupItem({
  label,
  className,
  children,
  ...props
}: ToggleGroupItemProps) {
  return (
    <Radix.Item
      {...props}
      className={cn(
        "type-body-strong inline-flex h-8 min-w-8 items-center justify-center rounded-sm border border-line-input bg-surface px-2.5 text-ink-muted",
        "hover:bg-surface-sunken hover:text-ink active:bg-primary-soft",
        "data-[state=on]:border-primary data-[state=on]:bg-primary-soft data-[state=on]:text-primary-soft-fg data-[state=on]:shadow-[inset_0_0_0_1px_var(--primary)]",
        "disabled:border-line disabled:bg-surface-sunken disabled:text-ink-subtle disabled:shadow-none",
        className,
      )}
    >
      {label ? (
        <>
          <span aria-hidden>{children}</span>
          <span className="sr-only">{label}</span>
        </>
      ) : (
        children
      )}
    </Radix.Item>
  );
}
