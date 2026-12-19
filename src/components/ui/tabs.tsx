"use client";

import { Tabs as Radix } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

interface TabsProps extends ComponentProps<typeof Radix.Root> {
  /** Underline for pages, segmented for panels. */
  variant?: "underline" | "segmented";
}

/** The selected marker does not move yet; P0.4 animates it. */
export function Tabs({
  variant = "underline",
  className,
  ...props
}: TabsProps) {
  return (
    <Radix.Root
      {...props}
      data-variant={variant}
      className={cn("group/tabs", className)}
    />
  );
}

export function TabsList({
  className,
  ...props
}: ComponentProps<typeof Radix.List>) {
  return (
    <Radix.List
      {...props}
      className={cn(
        "flex",
        "group-data-[variant=underline]/tabs:gap-5 group-data-[variant=underline]/tabs:border-b group-data-[variant=underline]/tabs:border-line-strong",
        "group-data-[variant=segmented]/tabs:inline-flex group-data-[variant=segmented]/tabs:gap-0.5 group-data-[variant=segmented]/tabs:rounded-md group-data-[variant=segmented]/tabs:border group-data-[variant=segmented]/tabs:border-line-strong group-data-[variant=segmented]/tabs:bg-surface-sunken group-data-[variant=segmented]/tabs:p-0.5",
        className,
      )}
    />
  );
}

export function TabsTrigger({
  className,
  ...props
}: ComponentProps<typeof Radix.Trigger>) {
  return (
    <Radix.Trigger
      {...props}
      className={cn(
        "type-body-strong inline-flex items-center gap-1.5 rounded-sm border border-transparent text-ink-muted hover:text-ink active:text-primary data-[state=active]:text-ink disabled:text-ink-subtle",
        "group-data-[variant=underline]/tabs:relative group-data-[variant=underline]/tabs:-mb-px group-data-[variant=underline]/tabs:h-10 group-data-[variant=underline]/tabs:px-1",
        "after:absolute after:inset-x-0 after:bottom-0 after:hidden after:h-0.5 after:bg-line-input group-data-[variant=underline]/tabs:hover:after:block group-data-[variant=underline]/tabs:data-[state=active]:after:block group-data-[variant=underline]/tabs:data-[state=active]:after:bg-primary group-data-[variant=underline]/tabs:disabled:after:hidden",
        "group-data-[variant=segmented]/tabs:h-7 group-data-[variant=segmented]/tabs:px-3 group-data-[variant=segmented]/tabs:data-[state=active]:border-line-input group-data-[variant=segmented]/tabs:data-[state=active]:bg-surface-raised",
        className,
      )}
    />
  );
}

export function TabsContent({
  className,
  ...props
}: ComponentProps<typeof Radix.Content>) {
  return <Radix.Content {...props} className={cn("pt-4", className)} />;
}
