import {
  ApiError,
  NotImplementedError,
  type ProfileView,
  type ShiftWindow,
} from "../../contracts";
import type { AuthApi } from "../../ports";

import type { ShiftVersion } from "./engine/clock";
import type { SimEngine } from "./engine/sim-engine";
import type { UserRow } from "./engine/tables";

const toWindow = ({
  timeZone,
  start,
  workdays,
}: ShiftVersion): ShiftWindow => ({ timeZone, start, workdays });

function toProfile(
  { shiftVersions, ...user }: UserRow,
  now: number,
): ProfileView {
  const inForce = shiftVersions.findLast((v) => v.effectiveFrom <= now);
  const next = shiftVersions.find((v) => v.effectiveFrom > now);
  return {
    ...user,
    ...(inForce && { shiftWindow: toWindow(inForce) }),
    ...(next && {
      nextShiftWindow: {
        ...toWindow(next),
        effectiveFrom: new Date(next.effectiveFrom).toISOString(),
      },
    }),
  };
}

/** The other operations come with the auth screens (P1.3) and Settings (P9.1). */
export function mockAuth(
  engine: SimEngine,
): Pick<AuthApi, "me" | "updateProfile"> {
  return {
    me: () => engine.read("auth.me", ({ user, now }) => toProfile(user, now)),
    updateProfile: (body) =>
      engine.write("auth.updateProfile", ({ user, now }) => {
        const { shiftWindow, ...changes } = body;
        if (shiftWindow) {
          throw new NotImplementedError("auth.updateProfile (shiftWindow)");
        }
        if (changes.displayName?.trim() === "") {
          throw new ApiError("ValidationError", {
            fieldErrors: { displayName: "Enter your name." },
          });
        }
        Object.assign(user, changes);
        return toProfile(user, now);
      }),
  };
}
