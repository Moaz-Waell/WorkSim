"use client";

import { Dialog as Radix } from "radix-ui";

import { z } from "@/design/z";
import { cn } from "@/lib/utils";

import { Modal, type ModalContentProps } from "./modal";
import { overlayMotion } from "./styles";

export const Sheet = Radix.Root;
export const SheetTrigger = Radix.Trigger;
export const SheetClose = Radix.Close;

const WIDTHS = { sm: "max-w-[420px]", lg: "max-w-[560px]" };

interface SheetContentProps extends ModalContentProps {
  /** 420 or 560 px. */
  size?: keyof typeof WIDTHS;
}

/** A panel on the right for reference material and details. */
export function SheetContent({ size = "sm", ...props }: SheetContentProps) {
  return (
    <Modal
      {...props}
      layer={z.sheet}
      closeOnBackdrop
      className={cn(
        "inset-y-0 right-0 w-full rounded-l-lg",
        overlayMotion.sheet,
        WIDTHS[size],
      )}
    />
  );
}
