"use client";

import { Popover as Radix } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { useLayer } from "./layer";
import { floatingStyles, overlayMotion } from "./styles";

export const Popover = Radix.Root;
export const PopoverTrigger = Radix.Trigger;
/** Places the panel when its button is not the Radix trigger. */
export const PopoverAnchor = Radix.Anchor;
export const PopoverClose = Radix.Close;

export const popoverStyles = cn(floatingStyles, "max-w-80 p-4");

interface PopoverContentProps extends ComponentProps<typeof Radix.Content> {
  /** Names the panel for screen readers. */
  "aria-label": string;
}

export function PopoverContent({
  className,
  style,
  ...props
}: PopoverContentProps) {
  const layer = useLayer();
  return (
    <Radix.Portal>
      <Radix.Content
        sideOffset={6}
        collisionPadding={8}
        {...props}
        style={{ zIndex: layer, ...style }}
        className={cn(popoverStyles, overlayMotion.floating, className)}
      />
    </Radix.Portal>
  );
}
