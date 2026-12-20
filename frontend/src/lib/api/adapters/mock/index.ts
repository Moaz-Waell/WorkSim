import * as idb from "idb-keyval";

import type { Api } from "../../ports";
import { withSilentRefresh } from "../silent-refresh";

import { createMockApi } from "./create-api";
import { createPersistence } from "./engine/persistence";
import { memorySettings, sessionSettings } from "./engine/settings";
import { SimEngine } from "./engine/sim-engine";

/** The mock in the browser: saved in IndexedDB, with the answer times of a network. */
export async function createBrowserMockApi(): Promise<Api> {
  // Written out, so that a production build drops the branch and its chunk (FE-R7).
  if (process.env.NEXT_PUBLIC_DEV_TOOLS === "1") {
    const settings = sessionSettings();
    const engine = new SimEngine({
      persistence: createPersistence(idb),
      settings,
      latency: true,
    });
    const { installDevHook } = await import("./dev-hook");
    installDevHook(engine, settings);
    return withSilentRefresh(createMockApi(engine));
  }
  return withSilentRefresh(
    createMockApi(
      new SimEngine({
        persistence: createPersistence(idb),
        settings: memorySettings(),
        latency: true,
      }),
    ),
  );
}
