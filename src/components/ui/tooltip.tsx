"use client";

import { Tooltip as Radix } from "radix-ui";
import {
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";

import { z } from "@/design/z";
import { cn } from "@/lib/utils";

import { Kbd } from "./kbd";
import { floatingStyles } from "./styles";

/** Once in the root layout, so that neighbouring tooltips share the open delay. */
export function TooltipProvider({ children }: { children: ReactNode }) {
  return <Radix.Provider delayDuration={400}>{children}</Radix.Provider>;
}

export const tooltipStyles = cn(
  floatingStyles,
  "type-body flex max-w-72 items-center gap-2 rounded-sm px-2 py-1",
);

interface TooltipProps {
  /** Without a label the tooltip stays closed. */
  label: string | undefined;
  shortcut?: string[];
  side?: ComponentProps<typeof Radix.Content>["side"];
  /** The one element that the tooltip describes. */
  children: ReactElement;
}

/** Opens after 400 ms on hover and at once on focus. */
export function Tooltip({ label, shortcut, side, children }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  const changeOpen = (next: boolean) => {
    // Radix closes a tooltip when the page scrolls. Tabbing to a control outside the view
    // scrolls it in, so the tooltip would vanish for keyboard users at once.
    const closedByScroll = !next && window.event?.type === "scroll";
    if (closedByScroll && trigger.current?.matches(":focus-visible")) return;
    setOpen(next);
  };

  return (
    <Radix.Root open={open && Boolean(label)} onOpenChange={changeOpen}>
      <Radix.Trigger asChild ref={trigger}>
        {children}
      </Radix.Trigger>
      <Radix.Portal>
        <Radix.Content
          side={side}
          sideOffset={6}
          collisionPadding={8}
          style={{ zIndex: z.tooltip }}
          className={tooltipStyles}
        >
          {label}
          {shortcut && <Kbd keys={shortcut} />}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
