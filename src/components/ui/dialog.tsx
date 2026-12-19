"use client";

import { Dialog as Radix } from "radix-ui";

import { z } from "@/design/z";
import { cn } from "@/lib/utils";

import { Modal, type ModalContentProps } from "./modal";
import { overlayMotion } from "./styles";

export const Dialog = Radix.Root;
export const DialogTrigger = Radix.Trigger;
export const DialogClose = Radix.Close;

export type DialogKind = "confirm" | "form" | "focus-task";

export const dialogWidths: Record<DialogKind, string> = {
  confirm: "max-w-110",
  form: "max-w-140",
  "focus-task": "max-w-220",
};

interface DialogContentProps extends ModalContentProps {
  kind: DialogKind;
}

/**
 * For a confirmation, a short form or a task that needs full attention (WS-SLOP-12).
 * Put Cancel first in the footer: focus starts there when the body has no control. A
 * destructive confirmation passes Cancel as `initialFocus`, so focus always starts there.
 */
export function DialogContent({ kind, ...props }: DialogContentProps) {
  return (
    <Modal
      {...props}
      layer={z.modal}
      role={kind === "confirm" ? "alertdialog" : "dialog"}
      closeOnBackdrop={false}
      className={cn(
        "top-1/2 left-1/2 max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 rounded-lg",
        overlayMotion.dialog,
        dialogWidths[kind],
      )}
    />
  );
}
