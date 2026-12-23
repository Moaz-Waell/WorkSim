import type { EngineState } from "../../engine/tables";

/**
 * The scenarios of one area: scenario id → the state the engine starts from.
 * An id is `<area>.<name>`, for example `auth.unverified`.
 */
export type Scenarios = Readonly<Record<string, () => EngineState>>;
