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
  timezone,
  shiftStart,
  workdays,
}: ShiftVersion): ShiftWindow => ({ timezone, shiftStart, workdays });

function toProfile(
  { shiftVersions, emailVerifiedAt, theme, ...user }: UserRow,
  now: number,
): ProfileView {
  const inForce = shiftVersions.findLast((v) => v.effectiveFrom <= now);
  const next = shiftVersions.find((v) => v.effectiveFrom > now);
  return {
    ...user,
    emailVerified: Boolean(emailVerifiedAt),
    uiTheme: theme,
    ...(inForce && { shiftWindow: toWindow(inForce) }),
    ...(next && {
      nextShiftWindow: {
        ...toWindow(next),
        effectiveFrom: new Date(next.effectiveFrom).toISOString(),
      },
    }),
  };
}

/** 15 minutes, in ms. The mock never ends it by itself: tests inject `TokenExpired`. */
const ACCESS_TOKEN_LIFE = 900_000;

/** The other operations come with the auth screens (P1.3) and Settings (P9.1). */
export function mockAuth(
  engine: SimEngine,
): Pick<AuthApi, "me" | "updateProfile" | "refresh" | "logout"> {
  return {
    refresh: () =>
      engine.read("auth.refresh", ({ user, now }) => {
        const { id, fullName, email, emailVerified, role, status } = toProfile(
          user,
          now,
        );
        return {
          user: { id, fullName, email, emailVerified, role, status },
          expiresAt: new Date(now + ACCESS_TOKEN_LIFE).toISOString(),
        };
      }),
    logout: () => engine.write("auth.logout", ({ signOut }) => signOut()),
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
