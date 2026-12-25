"use client";

import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "./keys";
import { useApi } from "./query-provider";

/** The first page of the inbox, newest first (I-83). */
export function useNotifications() {
  const { notification } = useApi();
  return useQuery({
    queryKey: queryKeys.notification.list(),
    queryFn: () => notification.list(),
  });
}
