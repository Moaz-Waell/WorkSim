"use client";

import { useRef, useState, type ReactNode } from "react";

import { IconButton } from "@/components/ui/button";
import { onDemand } from "@/lib/on-demand";

export interface PanelProps {
  close: () => void;
}

interface PopoverButtonProps {
  label: string;
  /** The name of the panel, when it differs from the one of the button. */
  panelLabel?: string;
  icon: ReactNode;
  className?: string;
  /** What the panel shows. Created once, outside the components. */
  content: ReturnType<typeof onDemand<PanelProps>>;
}

const PopoverPanel = onDemand(() => import("./popover-panel"));

/** A button of the top bar. Its panel loads when the pointer or the focus comes near it. */
export function PopoverButton({
  label,
  panelLabel = label,
  icon,
  className,
  content: Content,
}: PopoverButtonProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);

  const prepare = () =>
    Promise.all([PopoverPanel.preload(), Content.preload()]);

  return (
    <>
      <IconButton
        ref={trigger}
        label={label}
        icon={icon}
        className={className}
        aria-haspopup="dialog"
        aria-expanded={open}
        onPointerEnter={() => prepare().catch(() => {})}
        onFocus={() => prepare().catch(() => {})}
        onClick={() => {
          if (open) {
            setOpen(false);
            return;
          }
          // Both parts first, so that the panel never opens empty.
          prepare().then(
            () => {
              setUsed(true);
              setOpen(true);
            },
            () => {},
          );
        }}
      />
      {used && (
        <PopoverPanel
          open={open}
          onOpenChange={setOpen}
          anchor={trigger}
          label={panelLabel}
        >
          <Content close={() => setOpen(false)} />
        </PopoverPanel>
      )}
    </>
  );
}
