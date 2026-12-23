/**
 * All scenarios of the mock. This file is final: a new scenario goes in the file of its area.
 */
import type { EngineState } from "../../engine/tables";
import { createSeed } from "../seed";

import { admin } from "./admin";
import { auth } from "./auth";
import { board } from "./board";
import { catalog } from "./catalog";
import { certification } from "./certification";
import { chat } from "./chat";
import { dashboard } from "./dashboard";
import { editor } from "./editor";
import { landing } from "./landing";
import { notifications } from "./notifications";
import { onboarding } from "./onboarding";
import { portfolio } from "./portfolio";
import { quiz } from "./quiz";
import { review } from "./review";
import { settings } from "./settings";
import { workspace } from "./workspace";
import type { Scenarios } from "./types";

export const areas = {
  // admin
  admin,
  // auth
  auth,
  // board
  board,
  // catalog
  catalog,
  // certification
  certification,
  // chat
  chat,
  // dashboard
  dashboard,
  // editor
  editor,
  // landing
  landing,
  // notifications
  notifications,
  // onboarding
  onboarding,
  // portfolio
  portfolio,
  // quiz
  quiz,
  // review
  review,
  // settings
  settings,
  // workspace
  workspace,
} satisfies Record<string, Scenarios>;

const scenarios: Scenarios = Object.fromEntries(
  Object.values(areas).flatMap((area) => Object.entries(area)),
);

/** The state of a registered scenario, or else the default data with ids made from `seedId`. */
export function createState(seedId: string): EngineState {
  // Own properties only, so that "toString" is not a scenario.
  const scenario = Object.hasOwn(scenarios, seedId)
    ? scenarios[seedId]
    : undefined;
  return scenario ? { ...scenario(), seedId } : createSeed(seedId);
}
