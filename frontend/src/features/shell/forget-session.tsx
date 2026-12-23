"use client";

import { useEffect } from "react";

import { useForgetSession } from "@/lib/api/query/use-me";

/**
 * Empties this tab on the pages of a visitor, whichever way led there: signing out, M-14 or
 * the route guard. It runs after the page of the last user is gone. The pages about
 * verifying an email have a session, so they leave it out.
 */
export function ForgetSession() {
  const forget = useForgetSession();
  useEffect(() => forget(), [forget]);
  return null;
}
