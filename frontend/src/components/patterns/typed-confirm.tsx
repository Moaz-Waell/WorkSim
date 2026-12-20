"use client";

import { useState } from "react";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { en } from "@/content/strings/en";

import { ConfirmDialog, type ConfirmDialogProps } from "./confirm-dialog";

type TypedConfirmProps = Omit<ConfirmDialogProps, "danger" | "blockedReason">;

/** For account deletion: the button stays blocked until the word is typed (UI-16). */
export function TypedConfirm({
  children,
  onConfirm,
  onOpenChange,
  ...props
}: TypedConfirmProps) {
  const [typed, setTyped] = useState("");
  const matches = typed === en["typedConfirm.word"];

  return (
    <ConfirmDialog
      {...props}
      danger
      onOpenChange={(open) => {
        // A word left from last time must not unlock the button.
        setTyped("");
        onOpenChange(open);
      }}
      blockedReason={matches ? undefined : en["typedConfirm.label"]}
      onConfirm={onConfirm}
    >
      {children}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (matches && !props.busy) onConfirm();
        }}
      >
        <Field
          label={en["typedConfirm.label"]}
          helper={en["typedConfirm.helper"]}
        >
          <Input
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            readOnly={props.busy}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </Field>
      </form>
    </ConfirmDialog>
  );
}
