"use client";

import { createContext, useContext, type ReactNode } from "react";

import { z } from "@/design/z";

const LayerContext = createContext<number>(z.dropdown);

/** Lists and popovers opened inside a dialog or sheet have to appear above it. */
export function LayerProvider({
  layer,
  children,
}: {
  layer: number;
  children: ReactNode;
}) {
  return <LayerContext value={layer}>{children}</LayerContext>;
}

export const useLayer = () => useContext(LayerContext);
