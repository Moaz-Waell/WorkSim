import { ApiError, type EnrollmentId } from "../../contracts";

import type { Context } from "./engine/sim-engine";
import type { EnrollmentRow } from "./engine/tables";

/** Someone else's enrollment looks like one that does not exist (R-3). */
export function ownEnrollment(
  { tables, user }: Context,
  id: EnrollmentId | undefined,
): EnrollmentRow {
  const enrollment = id ? tables.enrollments[id] : undefined;
  if (enrollment?.learnerId !== user.id) throw new ApiError("NotFound");
  return enrollment;
}
