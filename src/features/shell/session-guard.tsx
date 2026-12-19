"use client";

import { usePathname, useRouter } from "next/navigation";
import { lazy, Suspense, useEffect, type ReactNode } from "react";

import type { UserRole } from "@/lib/api/contracts";
import { isSignedOut } from "@/lib/api/query/session-errors";
import { useMe } from "@/lib/api/query/use-me";
import { useShownError } from "@/lib/api/query/use-shown-error";
import { currentPath, signInPath } from "@/lib/session/roles";

const SessionError = lazy(() => import("./session-error"));

interface SessionGuardProps {
  allow: UserRole[];
  /** The frame of the shell, without anything that belongs to the user. */
  pending: ReactNode;
  children: ReactNode;
}

/**
 * Lets a signed-in user of the right role in (FR-09). It runs in the browser, because the
 * mock session lives in IndexedDB. The real gate is the API, which checks every request;
 * this one only decides what to show.
 */
export function SessionGuard({ allow, pending, children }: SessionGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const me = useMe();
  const error = useShownError(me);
  const role = me.data?.role;
  const allowed = role !== undefined && allow.includes(role);
  const wrongRole = role !== undefined && !allowed;
  const signedOut = error !== null && isSignedOut(error);

  useEffect(() => {
    if (signedOut) router.replace(signInPath(currentPath()));
    else if (wrongRole) router.replace("/forbidden");
  }, [signedOut, wrongRole, pathname, router]);

  if (allowed) return children;
  // After a token that cannot be renewed, M-14 opens over the frame.
  const failed = error && !signedOut && error.code !== "TokenExpired";
  if (!failed) return pending;
  return (
    <Suspense fallback={pending}>
      <SessionError
        error={error}
        retrying={me.isFetching}
        onRetry={() => void me.refetch()}
      />
    </Suspense>
  );
}

/** Shows its content to one role only. For use inside a guard. */
export function ForRole({
  role,
  children,
}: {
  role: UserRole;
  children: ReactNode;
}) {
  return useMe().data?.role === role ? children : null;
}
