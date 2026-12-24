import {
  ApiError,
  NotImplementedError,
  type ProfileView,
  type ShiftWindow,
} from "../../contracts";
import type { AuthApi } from "../../ports";

import type { ShiftVersion } from "./engine/clock";
import { identityService, toSession, toUserView } from "./engine/identity";
import type { SimEngine } from "./engine/sim-engine";
import type { UserRow } from "./engine/tables";

const toWindow = ({
  timezone,
  shiftStart,
  workdays,
}: ShiftVersion): ShiftWindow => ({ timezone, shiftStart, workdays });

/** Field by field: a row also holds what must never leave the engine (NFR-12). */
function toProfile(user: UserRow, now: number): ProfileView {
  const { bio, skillTags, githubUrl, linkedinUrl, shiftVersions } = user;
  const inForce = shiftVersions.findLast((v) => v.effectiveFrom <= now);
  const next = shiftVersions.find((v) => v.effectiveFrom > now);
  return {
    ...toUserView(user),
    ...(bio !== undefined && { bio }),
    skillTags,
    ...(githubUrl !== undefined && { githubUrl }),
    ...(linkedinUrl !== undefined && { linkedinUrl }),
    uiTheme: user.theme,
    emailDigestEnabled: user.emailDigestEnabled,
    ...(inForce && { shiftWindow: toWindow(inForce) }),
    ...(next && {
      nextShiftWindow: {
        ...toWindow(next),
        effectiveFrom: new Date(next.effectiveFrom).toISOString(),
      },
    }),
  };
}

/** Data export, deletion and the shift window come with Settings (P9.1). */
export function mockAuth(
  engine: SimEngine,
): Omit<AuthApi, "requestDataExport" | "requestDeletion"> {
  return {
    ...identityService(engine),
    refresh: () =>
      engine.read("auth.refresh", ({ user, now }) => toSession(user, now)),
    me: () => engine.read("auth.me", ({ user, now }) => toProfile(user, now)),
    updateProfile: (body) =>
      engine.write("auth.updateProfile", ({ user, now }) => {
        const { shiftWindow, uiTheme, ...changes } = body;
        if (shiftWindow) {
          throw new NotImplementedError("auth.updateProfile (shiftWindow)");
        }
        if (changes.fullName?.trim() === "") {
          throw new ApiError("ValidationError", {
            fieldErrors: { fullName: "Enter your name." },
          });
        }
        if (uiTheme) user.theme = uiTheme;
        Object.assign(
          user,
          // `null` clears a field; the row then has no value, like the column.
          Object.fromEntries(
            Object.entries(changes).map(([field, value]) => [
              field,
              value ?? undefined,
            ]),
          ),
        );
        return toProfile(user, now);
      }),
  };
}
