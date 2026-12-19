"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ProfileRequest } from "../contracts";

import { queryKeys } from "./keys";
import { useApi } from "./query-provider";

/** The signed-in user. */
export function useMe() {
  const { auth } = useApi();
  return useQuery({ queryKey: queryKeys.auth.me(), queryFn: () => auth.me() });
}

/** Changes run one after the other, so the last choice is also the last one saved. */
export function useUpdateProfile() {
  const { auth } = useApi();
  const client = useQueryClient();
  return useMutation({
    scope: { id: "profile" },
    mutationFn: (body: ProfileRequest) => auth.updateProfile(body),
    onSuccess: (profile) => client.setQueryData(queryKeys.auth.me(), profile),
  });
}
