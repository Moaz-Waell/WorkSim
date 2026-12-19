"use client";

import { lazy, Suspense, type ReactNode } from "react";

import { Toaster } from "@/components/patterns/toast";
import { QueryProvider } from "@/lib/api/query/query-provider";
import { useSessionEnded } from "@/lib/session/session-ended";

const SessionEndedDialog = lazy(() => import("./session-ended-dialog"));

function SessionEnd() {
  const ended = useSessionEnded((state) => state.ended);
  return (
    ended && (
      <Suspense fallback={null}>
        <SessionEndedDialog />
      </Suspense>
    )
  );
}

/**
 * For the pages that ask for data: the query cache, toasts and M-14. The landing page and
 * the public pages do without, which keeps their script small (§4.6).
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      {children}
      <SessionEnd />
      <Toaster />
    </QueryProvider>
  );
}
