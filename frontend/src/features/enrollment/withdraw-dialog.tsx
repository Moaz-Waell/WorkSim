"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import { format } from "@/content/strings/format";
import type { EnrollmentId } from "@/lib/api/contracts";
import { endsSession } from "@/lib/api/query/session-errors";
import { useWithdrawEnrollment } from "@/lib/api/query/use-enrollments";

export interface WithdrawDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  id: EnrollmentId;
  /** The enrollment in words: "Courier Dispatch (Backend)". */
  name: string;
  onWithdrawn: () => void;
}

/** M-09 (UC-13). Load it on demand: it brings the code of the dialogs. */
export default function WithdrawDialog({
  open,
  onOpenChange,
  id,
  name,
  onWithdrawn,
}: WithdrawDialogProps) {
  const { error, isPending, mutate, reset } = useWithdrawEnrollment();
  // M-14 opens above this dialog and says it.
  const shown = error && !endsSession(error) ? error : null;
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
      title={format(en["withdraw.title"], { name })}
      consequence={en["withdraw.consequence"]}
      description={en["withdraw.later"]}
      confirmLabel={en["action.withdraw"]}
      danger
      busy={isPending}
      onConfirm={() => mutate(id, { onSuccess: onWithdrawn })}
    >
      {shown && (
        <p role="alert" className="flex items-start gap-1.5 text-danger">
          <WarningCircleIcon
            size={16}
            aria-hidden
            className="mt-0.5 shrink-0"
          />
          {shown.code === "IllegalEnrollmentTransition"
            ? en["withdraw.completed"]
            : errors[shown.code]}
        </p>
      )}
    </ConfirmDialog>
  );
}
