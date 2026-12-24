"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

import type { SessionResponse } from "@/lib/api/contracts";
import { providerReturnTo, safeReturnTo } from "@/lib/session/return-to";
import { ROLE_HOME } from "@/lib/session/roles";

/** The way back in the address of this page, if it is safe. Only in the browser. */
export const returnToOfPage = () =>
  safeReturnTo(new URLSearchParams(location.search).get("returnTo"));

/** Opens the page the user wanted, or the home of their role (R3). */
export function useAfterSignIn() {
  const router = useRouter();
  return useCallback(
    ({ user }: SessionResponse, returnTo: string | undefined) => {
      providerReturnTo.clear();
      router.replace(safeReturnTo(returnTo) ?? ROLE_HOME[user.role]);
    },
    [router],
  );
}
