"use client";

import {
  lazy,
  Suspense,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";

import { IconButton } from "@/components/ui/button";

export interface PanelProps {
  close: () => void;
}

/** The content of a panel and how to load it. Created once, outside the components. */
export function panelContent(
  load: () => Promise<{ default: ComponentType<PanelProps> }>,
) {
  return { load, Content: lazy(load) };
}

interface PopoverButtonProps {
  label: string;
  icon: ReactNode;
  className?: string;
  panel: ReturnType<typeof panelContent>;
}

const loadPanel = () => import("./popover-panel");
const PopoverPanel = lazy(loadPanel);

/** A button of the top bar. Its panel loads when the pointer or the focus comes near it. */
export function PopoverButton({
  label,
  icon,
  className,
  panel: { load, Content },
}: PopoverButtonProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);

  const prepare = () => {
    // Offline: the press itself then fails and reaches the error page.
    Promise.all([loadPanel(), load()]).catch(() => {});
  };

  return (
    <>
      <IconButton
        ref={trigger}
        label={label}
        icon={icon}
        className={className}
        aria-haspopup="dialog"
        aria-expanded={open}
        onPointerEnter={prepare}
        onFocus={prepare}
        onClick={() => {
          setUsed(true);
          setOpen(!open);
        }}
      />
      {used && (
        <Suspense fallback={null}>
          <PopoverPanel
            open={open}
            onOpenChange={setOpen}
            anchor={trigger}
            label={label}
          >
            <Content close={() => setOpen(false)} />
          </PopoverPanel>
        </Suspense>
      )}
    </>
  );
}
