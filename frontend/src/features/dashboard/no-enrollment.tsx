import Link from "next/link";

import { EmptyState } from "@/components/patterns/empty-state";
import { buttonStyles } from "@/components/ui/button-styles";
import { en } from "@/content/strings/en";

import { useDrawings } from "./drawings-context";

interface NoEnrollmentProps {
  /** FR-13: only then can the learner enroll. The banner above has the way to it. */
  verified: boolean;
  hasCompleted: boolean;
}

export function NoEnrollment({ verified, hasCompleted }: NoEnrollmentProps) {
  const { emptyTable } = useDrawings();
  return (
    <EmptyState
      variant="page"
      headingLevel={3}
      illustration={emptyTable}
      message={
        !verified
          ? en["dashboard.verifyFirst"]
          : hasCompleted
            ? en["dashboard.noneOpen"]
            : en["dashboard.empty"]
      }
      action={
        verified && (
          <Link href="/catalog" className={buttonStyles()}>
            {en["dashboard.browseCatalog"]}
          </Link>
        )
      }
    />
  );
}
