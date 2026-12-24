"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { providerReturnTo } from "@/lib/session/return-to";
import { RESEND_SECONDS, resendCooldown } from "@/lib/session/resend-cooldown";

import type {
  EmailRequest,
  IdpProvider,
  LinkRequest,
  LoginRequest,
  RegisterRequest,
  ResetRequest,
  UserId,
} from "../contracts";

import { queryKeys } from "./keys";
import { useApi } from "./query-provider";
import { useForgetSession } from "./use-me";

/**
 * How passwords and tokens reach a mutation. The cache keeps the variables of every mutation
 * for a while, and a function shows nothing of what it returns (R11).
 */
type Secret<Body> = () => Body;

/** Starts a session: nothing of the last user may stay, and M-14 closes (R3). */
export function useLogin() {
  const { auth } = useApi();
  const forget = useForgetSession();
  return useMutation({
    gcTime: 0,
    mutationFn: (body: Secret<LoginRequest>) => auth.login(body()),
    onSuccess: forget,
  });
}

/** The password of an account that a provider also knows (S-15). */
export function useLinkFederated() {
  const { auth } = useApi();
  const forget = useForgetSession();
  return useMutation({
    gcTime: 0,
    mutationFn: (body: Secret<LinkRequest>) => auth.linkFederated(body()),
    onSuccess: forget,
  });
}

/** The first link goes out with the registration, so the cooldown is already running. */
export function useRegister() {
  const { auth } = useApi();
  return useMutation({
    gcTime: 0,
    mutationFn: (body: Secret<RegisterRequest>) => auth.register(body()),
    onSuccess: ({ id }) => resendCooldown.start(id, RESEND_SECONDS),
  });
}

/** The banner goes away with the new profile. */
export function useVerifyEmail() {
  const { auth } = useApi();
  const client = useQueryClient();
  return useMutation({
    gcTime: 0,
    mutationFn: (token: Secret<string>) => auth.verifyEmail(token()),
    onSuccess: () =>
      void client.invalidateQueries({ queryKey: queryKeys.auth.me() }),
  });
}

/** `user` only names the cooldown in this tab; the server knows who asks (FE-R5). */
export function useResendVerification(user: UserId | undefined) {
  const { auth } = useApi();
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => auth.resendVerification(),
    onSuccess: () => {
      if (user) resendCooldown.start(user, RESEND_SECONDS);
      // For an account that was verified elsewhere, the server changed nothing.
      void client.invalidateQueries({ queryKey: queryKeys.auth.me() });
    },
    onError: ({ code, retryAfter }) => {
      if (user && code === "RateLimited" && retryAfter) {
        resendCooldown.start(user, retryAfter);
      }
    },
  });
}

export function useRequestPasswordReset() {
  const { auth } = useApi();
  return useMutation({
    gcTime: 0,
    mutationFn: (body: EmailRequest) => auth.requestPasswordReset(body),
  });
}

/** It may have ended the session of this tab, so what the tab knows goes as well. */
export function useResetPassword() {
  const { auth } = useApi();
  const forget = useForgetSession();
  return useMutation({
    gcTime: 0,
    mutationFn: (body: Secret<ResetRequest>) => auth.resetPassword(body()),
    onSuccess: forget,
  });
}

/** Leaves for the provider with a full navigation, and comes back the same way (I-87). */
export function useFederatedStart() {
  const { auth } = useApi();
  return useMutation({
    mutationFn: async ({
      provider,
      returnTo,
    }: {
      provider: IdpProvider;
      returnTo: string | undefined;
    }) => {
      const url = await auth.federatedStartUrl(provider, returnTo);
      providerReturnTo.set(returnTo);
      return url;
    },
    onSuccess: (url) => location.assign(url),
  });
}

/** Asked once for every visit: the link lives for 10 minutes only. */
export function usePendingLink() {
  const { auth } = useApi();
  return useQuery({
    queryKey: queryKeys.auth.pendingLink(),
    queryFn: () => auth.pendingLink(),
    staleTime: Infinity,
    gcTime: 0,
  });
}
