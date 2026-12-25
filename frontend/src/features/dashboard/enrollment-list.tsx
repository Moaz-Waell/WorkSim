"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Skeleton } from "@/components/patterns/skeleton";
import { toast } from "@/components/patterns/toast";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import type { EnrollmentCard, TimeZone } from "@/lib/api/contracts";
import type { useEnrollments } from "@/lib/api/query/use-enrollments";
import { useShownError } from "@/lib/api/query/use-shown-error";
import { onDemand } from "@/lib/on-demand";

import { CompletedList } from "./completed-list";
import { enrollmentName, EnrollmentSheet } from "./enrollment-sheet";
import { NoEnrollment } from "./no-enrollment";
import { LoadError } from "./panel";
import type { Advances } from "./use-sprint-advance";

const WithdrawDialog = onDemand(
  () => import("@/features/enrollment/withdraw-dialog"),
);

function LoadingSheet() {
  return (
    <div className="min-h-60 border border-line-strong bg-surface p-5">
      <Skeleton variant="text" count={6} />
    </div>
  );
}

interface EnrollmentListProps {
  enrollments: ReturnType<typeof useEnrollments>;
  advances: Advances;
  zone: TimeZone;
  verified: boolean;
}

/** The left part of the page: open enrollments as sheets, completed ones as a short list. */
export function EnrollmentList({
  enrollments,
  advances,
  zone,
  verified,
}: EnrollmentListProps) {
  const error = useShownError(enrollments);
  const title = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  /** It stays after the dialog has closed, so that the dialog can leave with its text. */
  const [leaving, setLeaving] = useState<EnrollmentCard>();
  const [asking, setAsking] = useState(false);
  const [withdrawn, setWithdrawn] = useState(0);

  // The sheet and its menu are gone, and the dialog has let go of the focus.
  useEffect(() => {
    if (withdrawn > 0) heading.current?.focus();
  }, [withdrawn]);

  const cards = enrollments.data;
  const completed = cards?.filter(({ status }) => status === "completed") ?? [];
  const open = cards?.filter(({ status }) => status !== "completed") ?? [];

  return (
    <div className="grid min-w-0 content-start gap-8">
      <section aria-labelledby={title} className="grid gap-4">
        <h2
          ref={heading}
          id={title}
          tabIndex={-1}
          className="type-heading-md justify-self-start"
        >
          {en["dashboard.enrollments"]}
        </h2>
        {error ? (
          <div className="border border-line-strong bg-surface">
            <LoadError
              cause={en["loadError.enrollments"]}
              error={error}
              retrying={enrollments.isFetching}
              onRetry={() => void enrollments.refetch()}
            />
          </div>
        ) : !cards ? (
          <>
            <LoadingSheet />
            <LoadingSheet />
          </>
        ) : open.length === 0 ? (
          <NoEnrollment
            verified={verified}
            hasCompleted={completed.length > 0}
          />
        ) : (
          open.map((card) => (
            <EnrollmentSheet
              key={card.id}
              card={card}
              advancedFrom={advances[card.id]}
              onWithdraw={(next) => {
                setLeaving(next);
                setAsking(true);
              }}
            />
          ))
        )}
      </section>
      {completed.length > 0 && <CompletedList cards={completed} zone={zone} />}
      {leaving && (
        <WithdrawDialog
          key={leaving.id}
          open={asking}
          onOpenChange={setAsking}
          id={leaving.id}
          name={enrollmentName(leaving)}
          onWithdrawn={() => {
            setAsking(false);
            setWithdrawn((count) => count + 1);
            toast.success(
              format(en["withdraw.done"], { name: enrollmentName(leaving) }),
            );
          }}
        />
      )}
    </div>
  );
}
