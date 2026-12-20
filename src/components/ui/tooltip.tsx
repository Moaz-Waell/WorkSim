"use client";

import { Slot } from "radix-ui";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent,
  type ReactElement,
} from "react";

import { onDemand } from "@/lib/on-demand";

import type { TooltipPanelProps } from "./tooltip-panel";

const TooltipPanel = onDemand(() => import("./tooltip-panel"));

/** Hover opens after this long, or at once when another tooltip has just closed. */
const OPEN_DELAY = 400;
const SKIP_DELAY = 300;
/** Time to cross the gap between the control and its tooltip. */
const CLOSE_DELAY = 100;

let lastClosedAt = -Infinity;
/** At most one tooltip is open on the page. */
let closeOpenOne: (() => void) | undefined;

interface TooltipProps {
  /** Without a label the tooltip stays closed. */
  label: string | undefined;
  shortcut?: string[];
  side?: TooltipPanelProps["side"];
  /** The one element that the tooltip describes. */
  children: ReactElement;
}

/**
 * Opens after 400 ms on hover and at once on focus. Only the triggers are part of a page's
 * first load; the panel and its positioning code come with the first hover or focus. A
 * control that calls `preventDefault` on a press keeps its tooltip open.
 */
export function Tooltip({ label, shortcut, side, children }: TooltipProps) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pressed = useRef(false);
  const hovered = useRef(false);
  const [open, setOpen] = useState(false);
  const shown = open && Boolean(label);

  const schedule = (next: boolean, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), delay);
  };
  const show = () => {
    clearTimeout(timer.current);
    setOpen(true);
  };
  const close = () => {
    clearTimeout(timer.current);
    setOpen(false);
  };
  /** It stays until neither the pointer nor the focus needs it (WCAG 1.4.13). */
  const onEnter = () => {
    hovered.current = true;
    clearTimeout(timer.current);
  };
  const onLeave = () => {
    hovered.current = false;
    if (trigger.current?.matches(":focus-visible")) clearTimeout(timer.current);
    else schedule(false, CLOSE_DELAY);
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!shown) return;
    const closeThis = () => setOpen(false);
    closeOpenOne?.();
    closeOpenOne = closeThis;

    const onScroll = ({ target }: Event) => {
      const moved = target instanceof Node && target.contains(trigger.current);
      // Tabbing to a control outside the view scrolls it in; its tooltip has to stay.
      if (moved && !trigger.current?.matches(":focus-visible")) closeThis();
    };
    window.addEventListener("scroll", onScroll, { capture: true });
    return () => {
      window.removeEventListener("scroll", onScroll, { capture: true });
      if (closeOpenOne === closeThis) closeOpenOne = undefined;
      lastClosedAt = performance.now();
    };
  }, [shown]);

  return (
    <>
      <Slot.Root
        ref={trigger}
        aria-describedby={shown ? id : undefined}
        onPointerEnter={({ pointerType }: PointerEvent) => {
          if (pointerType === "touch" || !label) return;
          TooltipPanel.preload().catch(() => {});
          onEnter();
          const recent = performance.now() - lastClosedAt < SKIP_DELAY;
          if (!open) schedule(true, recent ? 0 : OPEN_DELAY);
        }}
        onPointerLeave={onLeave}
        onPointerDown={(event: PointerEvent) => {
          pressed.current = true;
          document.addEventListener(
            "pointerup",
            () => {
              pressed.current = false;
            },
            { once: true },
          );
          if (!event.defaultPrevented) close();
        }}
        onClick={(event) => {
          if (!event.defaultPrevented) close();
        }}
        onFocus={() => {
          if (!pressed.current) show();
        }}
        onBlur={() => {
          if (!hovered.current) close();
        }}
      >
        {children}
      </Slot.Root>
      {shown && (
        <TooltipPanel
          id={id}
          anchor={trigger}
          label={label!}
          shortcut={shortcut}
          side={side}
          onHover={onEnter}
          onLeave={onLeave}
          onDismiss={close}
        />
      )}
    </>
  );
}
