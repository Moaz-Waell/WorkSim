"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { EnrollmentStatus, NotificationType } from "@/lib/api/contracts";

/** Everything on the page that is drawn on the server, see `drawings.tsx`. */
export interface Drawings {
  chips: Record<EnrollmentStatus, ReactNode>;
  notifications: Record<NotificationType, ReactNode>;
  more: ReactNode;
  resume: ReactNode;
  onShift: ReactNode;
  offShift: ReactNode;
  emptyTable: ReactNode;
}

const DrawingsContext = createContext<Drawings | null>(null);
export const DrawingsProvider = DrawingsContext.Provider;

export function useDrawings(): Drawings {
  const drawings = useContext(DrawingsContext);
  if (!drawings) throw new Error("The dashboard needs its drawings");
  return drawings;
}
