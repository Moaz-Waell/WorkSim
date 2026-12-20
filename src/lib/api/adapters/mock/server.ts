import type { Api } from "../../ports";

import { createMockApi } from "./create-api";
import { memoryPersistence } from "./engine/persistence";
import { SimEngine } from "./engine/sim-engine";
import { createShowcase, SHOWCASE_NOW } from "./fixtures/showcase";

export { SHOWCASE } from "./fixtures/showcase";

/**
 * For server components (plan §4.3.4): the showcase records, no latency, no storage, and
 * every write is refused. The clock stands still, so a page is the same on every day.
 */
export const createServerMockApi = (): Api =>
  createMockApi(
    new SimEngine({
      persistence: memoryPersistence(createShowcase()),
      now: () => SHOWCASE_NOW,
      readOnly: true,
    }),
  );
