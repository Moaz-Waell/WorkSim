"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import { useMe } from "@/lib/api/query/use-me";
import { initialsOf } from "@/lib/initials";
import { onDemand } from "@/lib/on-demand";
import { ROLE_HOME } from "@/lib/session/roles";

import { PopoverButton, type PanelProps } from "./popover-button";

const HelpPanel = onDemand<PanelProps>(() => import("./help-panel"));
const UserPanel = onDemand<PanelProps>(() => import("./user-panel"));

/** The logo leads to the start page of the role. */
export function HomeLink({ children }: { children: ReactNode }) {
  const role = useMe().data?.role;
  return (
    <Link
      href={role ? ROLE_HOME[role] : "/"}
      tabIndex={0}
      className="inline-flex rounded-sm"
    >
      {children}
    </Link>
  );
}

export function HelpMenu({ icon }: { icon: ReactNode }) {
  return (
    <PopoverButton label={en["help.label"]} icon={icon} content={HelpPanel} />
  );
}

export function UserMenu() {
  const initials = initialsOf(useMe().data?.fullName ?? "");
  return (
    <PopoverButton
      // The name has to contain what the button shows (WCAG 2.5.3).
      label={format(en["user.button"], { initials })}
      panelLabel={en["user.label"]}
      icon={
        <span className="type-body-strong grid size-8 place-items-center rounded-pill border border-line-strong bg-primary-soft text-primary-soft-fg">
          {initials}
        </span>
      }
      className="rounded-pill"
      content={UserPanel}
    />
  );
}
