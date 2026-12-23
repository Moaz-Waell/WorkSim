/**
 * All UI strings. This file is final: new text goes in the file of its area, never here.
 */
import { admin } from "./admin";
import { auth } from "./auth";
import { board } from "./board";
import { catalog } from "./catalog";
import { certification } from "./certification";
import { chat } from "./chat";
import { common } from "./common";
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

/** For the test that no key is defined twice. Screens use `en`. */
export const areas = {
  admin,
  auth,
  board,
  catalog,
  certification,
  chat,
  common,
  dashboard,
  editor,
  landing,
  notifications,
  onboarding,
  portfolio,
  quiz,
  review,
  settings,
  workspace,
};

export const en = {
  ...admin,
  ...auth,
  ...board,
  ...catalog,
  ...certification,
  ...chat,
  ...common,
  ...dashboard,
  ...editor,
  ...landing,
  ...notifications,
  ...onboarding,
  ...portfolio,
  ...quiz,
  ...review,
  ...settings,
  ...workspace,
};

export type StringKey = keyof typeof en;
