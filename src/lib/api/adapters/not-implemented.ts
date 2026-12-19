import { NotImplementedError } from "../contracts";
import type { RealtimeApi, RestPorts } from "../ports";

import { ROUTES } from "./http/routes";

/** Every REST operation, each rejecting with a typed `NotImplementedError`. */
export function unimplementedPorts(): RestPorts {
  const ports = Object.entries(ROUTES).map(([port, operations]) => [
    port,
    Object.fromEntries(
      Object.keys(operations).map((operation) => [
        operation,
        () => Promise.reject(new NotImplementedError(`${port}.${operation}`)),
      ]),
    ),
  ]);
  return Object.fromEntries(ports) as RestPorts;
}

/** The socket comes in P6.1. Listening is harmless; everything else says so. */
export function unimplementedRealtime(): RealtimeApi {
  const refuse = (operation: string) => () =>
    Promise.reject(new NotImplementedError(`realtime.${operation}`));
  return {
    connect: refuse("connect"),
    subscribe: refuse("subscribe"),
    sendChat: refuse("sendChat"),
    lastSeen: refuse("lastSeen"),
    onEvent: () => () => {},
  };
}
