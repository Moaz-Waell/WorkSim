"use client";

import { useMemo, useRef } from "react";

import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import {
  PopoverButton,
  type PanelProps,
} from "@/features/shell/popover-button";
import { onDemand } from "@/lib/on-demand";

import { useDrawings } from "./drawings-context";
import { MenuContext } from "./enrollment-menu-context";

const MenuPanel = onDemand<PanelProps>(() => import("./enrollment-menu-panel"));

interface EnrollmentMenuProps {
  /** The enrollment in words, because a page can have two of these buttons. */
  name: string;
  onWithdraw: () => void;
}

/** "More actions" of an open enrollment. The panel loads with the first use. */
export function EnrollmentMenu({ name, onWithdraw }: EnrollmentMenuProps) {
  const { more } = useDrawings();
  const root = useRef<HTMLSpanElement>(null);
  const actions = useMemo(
    () => ({
      withdraw() {
        // The dialog gives the focus back to where it was: that has to be the button, because
        // the panel is gone by then.
        root.current?.querySelector("button")?.focus();
        onWithdraw();
      },
    }),
    [onWithdraw],
  );
  return (
    <MenuContext value={actions}>
      <span ref={root} className="inline-flex">
        <PopoverButton
          label={format(en["enrollment.moreActions"], { name })}
          icon={more}
          content={MenuPanel}
        />
      </span>
    </MenuContext>
  );
}
