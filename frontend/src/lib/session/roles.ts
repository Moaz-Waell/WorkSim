import type { UserRole } from "@/lib/api/contracts";

/** Where each role starts (FR-09, UI-07). */
export const ROLE_HOME: Record<UserRole, string> = {
  learner: "/dashboard",
  administrator: "/admin",
  proctor: "/proctor",
};

/** The sign-in page, with the way back to `path`. */
export const signInPath = (path: string) =>
  `/sign-in?returnTo=${encodeURIComponent(path)}`;

/** The page the user is on, with its query. Only in the browser. */
export const currentPath = () => location.pathname + location.search;
