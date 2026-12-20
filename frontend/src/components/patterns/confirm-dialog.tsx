"use client";

import { useRef, type ReactElement, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import { en } from "@/content/strings/en";

import { TitleBlock, type TitleBlockField } from "./title-block";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The button that opens it. Leave it out when code opens the dialog. */
  trigger?: ReactElement;
  title: string;
  /** Facts for the title block, such as the ticket and the revision. */
  fields?: TitleBlockField[];
  /** What happens, in one sentence. Shown in bold (UI-60). */
  consequence: string;
  description?: string;
  /** The same label as the button that opened the dialog (UI-02). */
  confirmLabel: string;
  /** For what cannot be undone: a red button, and the focus starts on Cancel. */
  danger?: boolean;
  /** The action is running: the dialog stays open and cannot be closed. */
  busy?: boolean;
  /** Blocks the confirm button and says why. */
  blockedReason?: string;
  onConfirm: () => void;
  children?: ReactNode;
}

/** Asks before something that cannot be undone or changes the simulation (UI-60). */
export function ConfirmDialog({
  open,
  onOpenChange,
  trigger,
  title,
  fields,
  consequence,
  description,
  confirmLabel,
  danger = false,
  busy = false,
  blockedReason,
  onConfirm,
  children,
}: ConfirmDialogProps) {
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent
        kind="confirm"
        title={title}
        header={
          fields &&
          ((heading) => <TitleBlock title={heading} fields={fields} />)
        }
        consequence={consequence}
        description={description}
        busy={busy}
        initialFocus={danger ? cancel : undefined}
        footer={
          <>
            <DialogClose asChild>
              <Button ref={cancel} variant="secondary" disabled={busy}>
                {en["action.cancel"]}
              </Button>
            </DialogClose>
            <Button
              variant={danger ? "danger" : "primary"}
              loading={busy}
              disabledReason={blockedReason}
              onClick={onConfirm}
            >
              {confirmLabel}
            </Button>
          </>
        }
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}
