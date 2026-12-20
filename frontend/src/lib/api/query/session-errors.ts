import { hashKey, type Query } from "@tanstack/react-query";

import { useSessionEnded } from "@/lib/session/session-ended";

import type { ApiError, ApiErrorCode } from "../contracts";

import { queryKeys } from "./keys";

const SIGNED_OUT: ApiErrorCode[] = ["SessionExpired", "SessionRevoked"];

/** There is no session (any more). The adapter has already tried to renew a token. */
export const isSignedOut = ({ code }: ApiError) => SIGNED_OUT.includes(code);

/** The errors that open M-14. */
export const endsSession = (error: ApiError) =>
  isSignedOut(error) || error.code === "TokenExpired";

/**
 * The one place that reacts to the end of a session (plan §4.5): M-14 opens over the page.
 * A first profile request without a session is no such end: nobody was signed in, and the
 * route guard goes to the sign-in page.
 */
export function onApiError(
  error: ApiError,
  query?: Query<unknown, unknown, unknown>,
): void {
  if (!endsSession(error)) return;
  const isFirstProfile =
    query?.queryHash === hashKey(queryKeys.auth.me()) &&
    query.state.data === undefined;
  if (isFirstProfile && isSignedOut(error)) return;
  useSessionEnded.getState().set(true);
}
