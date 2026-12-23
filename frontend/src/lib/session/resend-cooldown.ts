import type { UserId } from "@/lib/api/contracts";

/** FR-02: one link in this many seconds. */
export const RESEND_SECONDS = 60;

const keyOf = (user: UserId) => `worksim.resend.${user}`;
const listeners = new Set<() => void>();

/**
 * When a user may ask for the next verification link (R9). It is a point in time, so it
 * survives a reload and the banner and `/verify-email` always agree. The server decides;
 * this only remembers its last answer.
 */
export const resendCooldown = {
  /** In ms since 1970; 0 when nothing is known. */
  until(user: UserId): number {
    try {
      return Number(sessionStorage.getItem(keyOf(user))) || 0;
    } catch {
      return 0;
    }
  },
  start(user: UserId, seconds: number): void {
    try {
      sessionStorage.setItem(keyOf(user), `${Date.now() + seconds * 1000}`);
    } catch {
      // Storage is blocked: the server still refuses a request that comes too early.
    }
    listeners.forEach((listener) => listener());
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
};
