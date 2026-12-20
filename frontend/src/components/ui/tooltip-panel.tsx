"use client";

import { Portal } from "radix-ui";
import { DismissableLayer, Popper } from "radix-ui/internal";
import type { ComponentProps, RefObject } from "react";

import { z } from "@/design/z";

import { Kbd } from "./kbd";
import { tooltipStyles } from "./styles";

export interface TooltipPanelProps {
  id: string;
  anchor: RefObject<HTMLElement | null>;
  label: string;
  shortcut?: string[];
  side?: ComponentProps<typeof Popper.Content>["side"];
  /** The pointer may move onto the tooltip without closing it (WCAG 1.4.13). */
  onHover: () => void;
  onLeave: () => void;
  onDismiss: () => void;
}

/** The open tooltip. It loads with the first one, because it brings the positioning code. */
export default function TooltipPanel({
  id,
  anchor,
  label,
  shortcut,
  side = "top",
  onHover,
  onLeave,
  onDismiss,
}: TooltipPanelProps) {
  return (
    <Popper.Root>
      <Popper.Anchor virtualRef={anchor as RefObject<HTMLElement>} />
      <Portal.Root>
        {/* Escape closes the tooltip first, and only then the dialog around it. */}
        <DismissableLayer.Root
          asChild
          onFocusOutside={(event) => event.preventDefault()}
          onPointerDownOutside={(event) => event.preventDefault()}
          onDismiss={onDismiss}
        >
          <Popper.Content
            id={id}
            role="tooltip"
            side={side}
            sideOffset={6}
            collisionPadding={8}
            style={{ zIndex: z.tooltip }}
            className={tooltipStyles}
            onPointerEnter={onHover}
            onPointerLeave={onLeave}
          >
            {label}
            {shortcut && <Kbd keys={shortcut} />}
          </Popper.Content>
        </DismissableLayer.Root>
      </Portal.Root>
    </Popper.Root>
  );
}
