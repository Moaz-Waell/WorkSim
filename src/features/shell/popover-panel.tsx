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
        className="w-80 p-0"
        // Radix does not know the button: it would take a press on it for one outside, and
        // would not give the focus back.
        onInteractOutside={(event) => {
          if (anchor.current?.contains(event.target as Node)) {
            event.preventDefault();
          }
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          anchor.current?.focus();
        }}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
