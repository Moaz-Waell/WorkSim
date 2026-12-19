"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { en } from "@/content/strings/en";
import { useMe } from "@/lib/api/query/use-me";
import { initialsOf } from "@/lib/initials";
import { ROLE_HOME } from "@/lib/session/roles";

import { panelContent, PopoverButton } from "./popover-button";

const help = panelContent(() => import("./help-panel"));
const user = panelContent(() => import("./user-panel"));

/** The logo leads to the start page of the role. */
export function HomeLink({ children }: { children: ReactNode }) {
  const role = useMe().data?.role;
  return (
    <Link
      href={role ? ROLE_HOME[role] : "/"}
      tabIndex={0}
      className="rounded-sm"
    >
      {children}
    </Link>
  );
}

export function HelpMenu({ icon }: { icon: ReactNode }) {
  return <PopoverButton label={en["help.label"]} icon={icon} panel={help} />;
}

export function UserMenu() {
  const name = useMe().data?.fullName ?? "";
  return (
    <PopoverButton
      label={en["user.label"]}
      icon={
        <span className="type-body-strong grid size-8 place-items-center rounded-pill border border-line-strong bg-primary-soft text-primary-soft-fg">
          {initialsOf(name)}
        </span>
      }
      className="rounded-pill"
      panel={user}
    />
  );
}
