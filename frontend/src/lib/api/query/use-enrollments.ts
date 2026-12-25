"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type {
  ApiError,
  EnrollmentCard,
  EnrollmentId,
  ShiftStatusView,
} from "../contracts";

import { queryKeys } from "./keys";
import { useApi } from "./query-provider";

/** The learner's enrollments, in the order of the server (I-89). */
export function useEnrollments() {
  const { enrollment } = useApi();
  return useQuery({
    queryKey: queryKeys.enrollment.mine(),
    queryFn: () => enrollment.myEnrollments(),
  });
}

/** The clock of this device may be ahead: then the answer still names a time that has passed. */
const EARLY_RETRY = 60_000;

/** How long an answer about the shift holds, in ms from its arrival. */
export function shiftHoldsFor(
  { nextChangeAt }: Partial<ShiftStatusView>,
  arrivedAt: number,
): number {
  const change = Date.parse(nextChangeAt ?? "");
  if (Number.isNaN(change)) return Infinity;
  return change > arrivedAt ? change - arrivedAt : EARLY_RETRY;
}

/**
 * Whether the learner is on shift. It asks again when the shift starts or ends, and never in
 * between (I-92). A tab that slept over that moment asks once when it becomes visible, because
 * the answer is then out of date.
 */
export function useShift(
  card: Pick<EnrollmentCard, "id" | "status"> | undefined,
) {
  const { enrollment } = useApi();
  return useQuery({
    queryKey: queryKeys.enrollment.shift(
      card?.id ?? "",
      card?.status ?? "active",
    ),
    queryFn: () => enrollment.shift(card!.id),
    enabled: card !== undefined,
    placeholderData: keepPreviousData,
    staleTime: ({ state }) =>
      state.data ? shiftHoldsFor(state.data, state.dataUpdatedAt) : 0,
    refetchInterval: ({ state: { data, dataUpdatedAt, status } }) => {
      // After an error the learner decides, with "Try again".
      if (!data || status === "error") return false;
      const holds = shiftHoldsFor(data, dataUpdatedAt);
      if (holds === Infinity) return false;
      return Math.max(1000, dataUpdatedAt + holds - Date.now());
    },
  });
}

/** What the list shows is no longer true: another tab, or the server, was faster. */
const isOutdated = ({ code }: ApiError) =>
  code === "IllegalEnrollmentTransition" || code === "NotFound";

/** Ends the pause (I-91). It is done when the list is fresh; the shift follows the new status. */
export function useResumeEnrollment() {
  const { enrollment } = useApi();
  const client = useQueryClient();
  const refresh = () =>
    client.invalidateQueries({ queryKey: queryKeys.enrollment.mine() });
  return useMutation({
    mutationFn: (id: EnrollmentId) => enrollment.resume(id),
    onSuccess: refresh,
    onError: (error) => {
      if (isOutdated(error)) void refresh();
    },
  });
}

/** UC-13. The enrollment leaves the list at once; everything else about enrollments is asked again. */
export function useWithdrawEnrollment() {
  const { enrollment } = useApi();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: EnrollmentId) => enrollment.withdraw(id),
    onSuccess: async (_, id) => {
      await client.cancelQueries({ queryKey: queryKeys.enrollment.mine() });
      client.setQueryData<EnrollmentCard[]>(
        queryKeys.enrollment.mine(),
        (cards) => cards?.filter((card) => card.id !== id),
      );
      void client.invalidateQueries({
        queryKey: queryKeys.enrollment.all,
        // Nobody needs the shift or the onboarding of what is gone.
        predicate: ({ queryKey }) => !queryKey.includes(id),
      });
    },
    onError: (error) => {
      if (!isOutdated(error)) return;
      void client.invalidateQueries({ queryKey: queryKeys.enrollment.mine() });
    },
  });
}
