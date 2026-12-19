import type { Api } from "../../ports";
import { unimplementedPorts, unimplementedRealtime } from "../not-implemented";

/** Skeleton: the routes are in `routes.ts`, the fetch and WebSocket clients come later. */
export function createHttpAdapter(): Api {
  return {
    ...unimplementedPorts(),
    realtime: unimplementedRealtime(),
    admin: {},
    cert: {},
  };
}
