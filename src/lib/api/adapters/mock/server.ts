import type { Api } from "../../ports";

import { createMockApi } from "./create-api";
import { SimEngine } from "./engine/sim-engine";

/**
 * For server components in mock mode (plan §4.3.4): the seed only, no latency, no storage,
 * and every write is refused. The public pages use it from P9.2 on.
 */
export const createServerMockApi = (seedId?: string): Api =>
  createMockApi(new SimEngine({ seedId, readOnly: true }));
