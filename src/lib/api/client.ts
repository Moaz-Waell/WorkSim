import { ApiError, type ApiMode } from "./contracts";
import type { Api, RealtimeApi, RestPorts } from "./ports";
import { ROUTES } from "./adapters/http/routes";

/** "mock" unless the build says "http". A typo must not fall back to demo data. */
export function readApiMode(value = process.env.NEXT_PUBLIC_API_MODE): ApiMode {
  if (value === undefined || value === "" || value === "mock") return "mock";
  if (value === "http") return "http";
  throw new Error(`NEXT_PUBLIC_API_MODE must be "mock" or "http": ${value}`);
}

const ADAPTERS: Record<ApiMode, () => Promise<Api>> = {
  mock: async () => {
    // Written out, so that an http build drops the branch, the engine and its demo data.
    if (process.env.NEXT_PUBLIC_API_MODE !== "http") {
      return (await import("./adapters/mock")).createBrowserMockApi();
    }
    throw new Error("This build has no mock adapter");
  },
  http: async () => (await import("./adapters/http")).createHttpAdapter(),
};

type AnyPort = Record<string, (...args: unknown[]) => Promise<unknown>>;

/**
 * The ports of one mode. The adapter is loaded with the first call, so a page that asks for
 * no data does not carry the mock engine, and the other adapter is never loaded.
 */
export function createApi(mode: ApiMode, adapters = ADAPTERS): Api {
  let loading: Promise<Api> | undefined;
  const load = () =>
    (loading ??= adapters[mode]().catch(() => {
      // The script did not arrive. The next call tries again.
      loading = undefined;
      throw new ApiError("NetworkError");
    }));

  const ports = Object.fromEntries(
    Object.entries(ROUTES).map(([port, operations]) => [
      port,
      Object.fromEntries(
        Object.keys(operations).map((operation) => [
          operation,
          async (...args: unknown[]) => {
            const adapter = (await load()) as unknown as Record<
              string,
              AnyPort
            >;
            return adapter[port]![operation]!(...args);
          },
        ]),
      ),
    ]),
  ) as unknown as RestPorts;

  const realtime: RealtimeApi = {
    connect: async () => (await load()).realtime.connect(),
    subscribe: async (id) => (await load()).realtime.subscribe(id),
    sendChat: async (frame) => (await load()).realtime.sendChat(frame),
    lastSeen: async (channel) => (await load()).realtime.lastSeen(channel),
    onEvent(handler) {
      let stop: (() => void) | undefined;
      let stopped = false;
      load().then(
        (api) => {
          if (!stopped) stop = api.realtime.onEvent(handler);
        },
        () => {
          // `connect` reports the same failure to whoever waits for it.
        },
      );
      return () => {
        stopped = true;
        stop?.();
      };
    },
  };

  return { ...ports, realtime, admin: {}, cert: {} };
}

/** The ports of this build. Components reach them through hooks only (FE-R1). */
export const api = createApi(readApiMode());
