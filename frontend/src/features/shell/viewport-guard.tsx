"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";

const FITS = "(min-width: 1280px) and (min-height: 720px)";

function subscribe(listener: () => void) {
  const query = matchMedia(FITS);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

interface ViewportGuardProps {
  tooSmall: ReactNode;
  children: ReactNode;
}

/**
 * Shows the workspace from 1280 × 720 on (UI-10). A workspace that was open stays mounted
 * while the window is too small, so that nothing in it is lost.
 */
export function ViewportGuard({ tooSmall, children }: ViewportGuardProps) {
  const fits = useSyncExternalStore(
    subscribe,
    () => matchMedia(FITS).matches,
    () => false,
  );
  const [opened, setOpened] = useState(fits);
  if (fits && !opened) setOpened(true);
  return (
    <>
      {!fits && tooSmall}
      {(fits || opened) && (
        <div hidden={!fits} className={fits ? "min-h-0 flex-1" : undefined}>
          {children}
        </div>
      )}
    </>
  );
}
