"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { EnrollRequest } from "../contracts";

import { queryKeys } from "./keys";
import { useApi } from "./query-provider";

/** UC-10. The catalog and the dashboard both show the learner's enrollments. */
export function useEnroll() {
  const { enrollment } = useApi();
  const client = useQueryClient();
  const refresh = () =>
    void client.invalidateQueries({ queryKey: queryKeys.enrollment.all });
  return useMutation({
    mutationFn: (body: EnrollRequest) => enrollment.enroll(body),
    onSuccess: refresh,
    onError: ({ code }) => {
      // The page did not know about an enrollment that was made elsewhere.
      if (code === "EnrollmentLimit") refresh();
    },
  });
}
