"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useCallback } from "react";

import { useSessionEnded } from "@/lib/session/session-ended";
import { themePending } from "@/lib/theme/theme-choice";

import { ApiError, type ProfileRequest } from "../contracts";

import { queryKeys } from "./keys";
import { useApi } from "./query-provider";
import { isSignedOut } from "./session-errors";

/**
 * The signed-in user. People verify their email in another tab, so until then the answer
 * counts as old each time this tab becomes visible.
 */
export function useMe() {
  const { auth } = useApi();
  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: () => auth.me(),
    refetchOnWindowFocus: ({ state }) =>
      state.data?.emailVerified === false ? "always" : true,
  });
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

/** Asks again who is signed in, whatever the cache says. Nobody is the answer `null`. */
export function useRefreshMe() {
  const { auth } = useApi();
  const client = useQueryClient();
  return useCallback(
    () =>
      client
        .fetchQuery({
          queryKey: queryKeys.auth.me(),
          queryFn: () => auth.me(),
          staleTime: 0,
        })
        .catch(() => null),
    [auth, client],
  );
}

/**
 * Forgets everything about the user of this tab, for the sign-in pages. A theme choice that
 * was not saved goes too: at the next sign-in the account wins.
 */
export function useForgetSession() {
  const client = useQueryClient();
  return useCallback(() => {
    client.clear();
    themePending.clear();
    useSessionEnded.getState().set(false);
  }, [client]);
}

export function useLogout() {
  const { auth } = useApi();
  return useMutation({
    mutationFn: async () => {
      try {
        await auth.logout();
      } catch (error) {
        // The session is over already, which is what the user asked for.
        if (!(error instanceof ApiError && isSignedOut(error))) throw error;
      }
    },
  });
}
