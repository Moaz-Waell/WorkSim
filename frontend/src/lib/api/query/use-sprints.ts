"use client";

import { queryOptions, useQueries, useQuery } from "@tanstack/react-query";

import type { EnrollmentId } from "../contracts";
import type { Api } from "../ports";

import { queryKeys } from "./keys";
import { useApi } from "./query-provider";

const sprintsOf = ({ kanban }: Api, id: EnrollmentId) =>
  queryOptions({
    queryKey: queryKeys.kanban.sprints(id),
    queryFn: () => kanban.sprints(id),
  });

/** The sprints of one enrollment, the first one first (I-90). */
export function useSprints(id: EnrollmentId, { enabled = true } = {}) {
  const api = useApi();
  return useQuery({ ...sprintsOf(api, id), enabled });
}

/** The same for several enrollments, in their order. Each can fail alone. */
export function useSprintLists(ids: EnrollmentId[]) {
  const api = useApi();
  return useQueries({ queries: ids.map((id) => sprintsOf(api, id)) });
}
