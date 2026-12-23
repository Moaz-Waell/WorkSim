import type { Api } from "../../ports";
import { unimplementedPorts, unimplementedRealtime } from "../not-implemented";
import { withSilentRefresh } from "../silent-refresh";

/** Skeleton: the routes are in `routes.ts`, the fetch and WebSocket clients come later. */
export function createHttpAdapter(): Api {
  return withSilentRefresh({
    ...unimplementedPorts(),
    realtime: unimplementedRealtime(),
    admin: {},
    cert: {},
  });
}
