"use client";

import { toast } from "@/components/patterns/toast";
import { Button } from "@/components/ui/button";
import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import type { ApiError, EnrollmentId } from "@/lib/api/contracts";
import { endsSession } from "@/lib/api/query/session-errors";
import { useResumeEnrollment } from "@/lib/api/query/use-enrollments";

import { useDrawings } from "./drawings-context";

interface ResumeButtonProps {
  id: EnrollmentId;
  "aria-describedby": string;
  /** The simulation runs again, and this button is about to go. */
  onResumed: () => void;
}

/** Ends the pause (UI-59). The sheet changes only with the answer. */
export function ResumeButton({ id, onResumed, ...props }: ResumeButtonProps) {
  const { resume: drawing } = useDrawings();
  const { isPending, mutateAsync } = useResumeEnrollment();
  const resume = () =>
    // The promise and not the callbacks of `mutate`: those are lost with the button.
    mutateAsync(id).then(
      () => {
        toast.success(en["enrollment.resumed"]);
        onResumed();
      },
      (error: ApiError) => {
        // M-14 says it already.
        if (!endsSession(error)) toast.error(errors[error.code]);
      },
    );
  return (
    <Button
      {...props}
      icon={drawing}
      loading={isPending}
      onClick={() => void resume()}
    >
      {en["action.resumeNow"]}
    </Button>
  );
}
