import { ApiError } from "../contracts";
import type { Api, RestPorts } from "../ports";

/** They run without an access token, so an expired one cannot stop them. */
const WITHOUT_TOKEN = new Set(["auth.login", "auth.refresh"]);

const isExpired = (error: unknown) =>
  error instanceof ApiError && error.code === "TokenExpired";

type Operation = (...args: unknown[]) => Promise<unknown>;

/**
 * An expired access token is renewed once and the call is sent once more (plan §4.5, SEQ-08).
 * That is safe for a write too: the guard refuses the token before any work starts. Calls
 * that fail together share one refresh, because a refresh token can be used only once. When
 * this does not help, the caller gets the `TokenExpired` error, and the app asks to sign in.
 */
export function withSilentRefresh(api: Api): Api {
  let refreshing: Promise<unknown> | undefined;
  const refresh = () =>
    (refreshing ??= api.auth.refresh().finally(() => {
      refreshing = undefined;
    }));

  const wrap =
    (call: Operation): Operation =>
    async (...args) => {
      try {
        return await call(...args);
      } catch (error) {
        if (!isExpired(error)) throw error;
        try {
          await refresh();
        } catch {
          throw error;
        }
        return call(...args);
      }
    };

  const { realtime, admin, cert, ...rest } = api;
  const ports = Object.entries(rest).map(([port, operations]) => [
    port,
    Object.fromEntries(
      Object.entries(operations as unknown as Record<string, Operation>).map(
        ([name, call]) => [
          name,
          WITHOUT_TOKEN.has(`${port}.${name}`) ? call : wrap(call),
        ],
      ),
    ),
  ]);
  return {
    ...(Object.fromEntries(ports) as RestPorts),
    realtime,
    admin,
    cert,
  };
}
