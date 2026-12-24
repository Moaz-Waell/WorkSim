import type { EngineState, UserRow } from "../../engine/tables";
import { createSeed } from "../seed";

import type { Scenarios } from "./types";

/** The default seed with a change. Its learner is Nour Adel. */
function variant(change: (state: EngineState, nour: UserRow) => void) {
  const state = createSeed("default");
  change(state, state.tables.users[state.sessionUserId!]!);
  return state;
}

/** Mock states of the "auth" area. Only the task that builds this area adds scenarios. */
export const auth: Scenarios = {
  "auth.signed-out": () =>
    variant((state) => {
      state.sessionUserId = null;
    }),
  "auth.unverified": () =>
    variant((_, nour) => {
      delete nour.emailVerifiedAt;
    }),
  /** Suspended while signed in. Sign out to meet it at sign-in. */
  "auth.suspended": () =>
    variant((_, nour) => {
      nour.status = "suspended";
    }),
  /** For 15 minutes from now, whenever that is. */
  "auth.locked": () =>
    variant((state, nour) => {
      state.sessionUserId = null;
      state.identity.lockedUntil[nour.email] = Date.now() + 15 * 60_000;
    }),
  /** Back from Google, for 10 minutes from now. */
  "auth.pending-link": () =>
    variant((state, nour) => {
      state.sessionUserId = null;
      state.identity.pendingLink = {
        provider: "google",
        subject: "mock-google-nour",
        email: nour.email,
        expiresAt: Date.now() + 10 * 60_000,
      };
    }),
};
