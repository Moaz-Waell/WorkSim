import type { EnrollmentId, EnrollmentStatus } from "@/lib/api/contracts";

export const onboardingPath = (id: EnrollmentId) =>
  `/enrollments/${id}/onboarding`;

/** Where an open enrollment goes on: the workspace is locked until onboarding ends (FR-17). */
export const enrollmentPath = ({
  id,
  status,
}: {
  id: EnrollmentId;
  status: EnrollmentStatus;
}) => (status === "onboarding" ? onboardingPath(id) : `/w/${id}`);
