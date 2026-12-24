"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { stage, type SlotName } from "./scene-progress";

interface SceneSlotProps {
  name: SlotName;
  className?: string;
  /** The drawing that fills the slot while the canvas is not in it. */
  children: ReactNode;
}

/** A place for the one canvas. Its size comes from the drawing, never from the canvas. */
export function SceneSlot({ name, className, children }: SceneSlotProps) {
  const slot = useRef<HTMLDivElement>(null);
  useEffect(() => stage.addSlot(name, slot.current!), [name]);
  return (
    <div ref={slot} data-scene-slot={name} className={className}>
      {children}
    </div>
  );
}
