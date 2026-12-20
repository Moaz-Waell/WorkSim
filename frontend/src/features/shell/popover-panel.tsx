"use client";

import type { ReactNode, RefObject } from "react";

import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";

interface PopoverPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  anchor: RefObject<HTMLButtonElement | null>;
  label: string;
  children: ReactNode;
}

export default function PopoverPanel({
  open,
  onOpenChange,
  anchor,
  label,
  children,
}: PopoverPanelProps) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverAnchor virtualRef={anchor as RefObject<HTMLButtonElement>} />
      <PopoverContent
        aria-label={label}
        align="end"
        // Below the edge of the top bar.
        sideOffset={11}
        className="w-80 p-0 outline-none"
        // Radix skips links and would start on the first button, which is "Sign out".
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
        // Radix does not know the button: it would take a press on it for one outside, and
        // would not give the focus back.
        onInteractOutside={(event) => {
          if (anchor.current?.contains(event.target as Node)) {
            event.preventDefault();
          }
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          // Another panel may have opened while this one was closing; the focus is its own.
          const { activeElement } = document;
          const free = !activeElement || activeElement === document.body;
          if (free) anchor.current?.focus();
        }}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
