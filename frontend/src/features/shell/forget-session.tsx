"use client";

import { useEffect } from "react";

import { useForgetSession } from "@/lib/api/query/use-me";

/**
 * Empties this tab on the sign-in pages, whichever way led there: signing out, M-14 or the
 * route guard. It runs after the page of the last user is gone.
 */
export function ForgetSession() {
  const forget = useForgetSession();
  useEffect(() => forget(), [forget]);
  return null;
}
