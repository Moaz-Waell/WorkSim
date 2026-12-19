"use client";

import * as m from "motion/react-m";
import { Tabs as Radix } from "radix-ui";
import {
  createContext,
  useContext,
  useId,
  useState,
  type ComponentProps,
} from "react";

import { spring } from "@/design/motion";
import { useReducedMotion } from "@/lib/theme/use-reduced-motion";
import { cn } from "@/lib/utils";

import { MotionScope } from "./motion-scope";

interface TabsProps extends Omit<
  ComponentProps<typeof Radix.Root>,
  "value" | "defaultValue"
> {
  /** Underline for pages, segmented for panels. */
  variant?: "underline" | "segmented";
  value?: string;
  defaultValue?: string;
}

const TabsContext = createContext({ selected: "", markerId: "" });

export function Tabs({
  variant = "underline",
  value,
  defaultValue = "",
  onValueChange,
  className,
  ...props
}: TabsProps) {
  const [inner, setInner] = useState(defaultValue);
  const selected = value ?? inner;
  return (
    <TabsContext value={{ selected, markerId: useId() }}>
      {/* Here and not around the marker, which moves to another trigger. */}
      <MotionScope>
        <Radix.Root
          {...props}
          value={selected}
          onValueChange={(next) => {
            setInner(next);
            onValueChange?.(next);
          }}
          data-variant={variant}
          className={cn("group/tabs", className)}
        />
      </MotionScope>
    </TabsContext>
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
        // Its own stacking context: the marker lies above the list and below every label.
        "isolate flex",
        "group-data-[variant=underline]/tabs:gap-5 group-data-[variant=underline]/tabs:border-b group-data-[variant=underline]/tabs:border-line-strong",
        "group-data-[variant=segmented]/tabs:inline-flex group-data-[variant=segmented]/tabs:gap-0.5 group-data-[variant=segmented]/tabs:rounded-md group-data-[variant=segmented]/tabs:border group-data-[variant=segmented]/tabs:border-line-strong group-data-[variant=segmented]/tabs:bg-surface-sunken group-data-[variant=segmented]/tabs:p-0.5",
        className,
      )}
    />
  );
}

/** Marks the selected tab. It slides to the next one, or jumps under reduced motion. */
function Marker() {
  const { selected, markerId } = useContext(TabsContext);
  const reduced = useReducedMotion();
  const className = cn(
    "absolute -z-1",
    "group-data-[variant=underline]/tabs:inset-x-0 group-data-[variant=underline]/tabs:bottom-0 group-data-[variant=underline]/tabs:h-0.5 group-data-[variant=underline]/tabs:bg-primary",
    "group-data-[variant=segmented]/tabs:-inset-px group-data-[variant=segmented]/tabs:rounded-sm group-data-[variant=segmented]/tabs:border group-data-[variant=segmented]/tabs:border-line-input group-data-[variant=segmented]/tabs:bg-surface-raised",
  );
  if (reduced) {
    return <span aria-hidden data-tab-marker className={className} />;
  }
  return (
    <m.span
      aria-hidden
      data-tab-marker
      layoutId={markerId}
      // Only a new selection moves it, not a layout shift elsewhere on the page.
      layoutDependency={selected}
      transition={spring.soft}
      className={className}
    />
  );
}

export function TabsTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof Radix.Trigger>) {
  const { selected } = useContext(TabsContext);
  return (
    <Radix.Trigger
      {...props}
      className={cn(
        "type-body-strong relative inline-flex items-center gap-1.5 rounded-sm border border-transparent text-ink-muted hover:text-ink active:text-primary data-[state=active]:text-ink disabled:text-ink-subtle",
        "group-data-[variant=underline]/tabs:-mb-px group-data-[variant=underline]/tabs:h-10 group-data-[variant=underline]/tabs:px-1",
        "after:absolute after:inset-x-0 after:bottom-0 after:-z-2 after:hidden after:h-0.5 after:bg-line-input group-data-[variant=underline]/tabs:hover:after:block group-data-[variant=underline]/tabs:disabled:after:hidden",
        "group-data-[variant=segmented]/tabs:h-7 group-data-[variant=segmented]/tabs:px-3",
        className,
      )}
    >
      {props.value === selected && <Marker />}
      {children}
    </Radix.Trigger>
  );
}

export function TabsContent({
  className,
  ...props
}: ComponentProps<typeof Radix.Content>) {
  return <Radix.Content {...props} className={cn("pt-4", className)} />;
}
