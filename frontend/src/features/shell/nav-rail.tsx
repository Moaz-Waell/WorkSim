import { BooksIcon } from "@phosphor-icons/react/dist/ssr/Books";
import { ClipboardTextIcon } from "@phosphor-icons/react/dist/ssr/ClipboardText";
import { GaugeIcon } from "@phosphor-icons/react/dist/ssr/Gauge";
import { GearSixIcon } from "@phosphor-icons/react/dist/ssr/GearSix";
import { IdentificationBadgeIcon } from "@phosphor-icons/react/dist/ssr/IdentificationBadge";
import { KanbanIcon } from "@phosphor-icons/react/dist/ssr/Kanban";
import { LockSimpleIcon } from "@phosphor-icons/react/dist/ssr/LockSimple";
import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr/SealCheck";
import { SidebarSimpleIcon } from "@phosphor-icons/react/dist/ssr/SidebarSimple";
import { SquaresFourIcon } from "@phosphor-icons/react/dist/ssr/SquaresFour";
import { StackIcon } from "@phosphor-icons/react/dist/ssr/Stack";
import { UsersIcon } from "@phosphor-icons/react/dist/ssr/Users";
import type { ComponentType, ReactNode } from "react";

import { en, type StringKey } from "@/content/strings/en";
import { z } from "@/design/z";
import type { UserRole } from "@/lib/api/contracts";
import { ROLE_HOME } from "@/lib/session/roles";

import { NavItem } from "./nav-item";
import { RailToggle } from "./rail-toggle";
import { ForRole } from "./session-guard";

interface Destination {
  href: string;
  label: StringKey;
  icon: ComponentType<{ weight?: "regular" | "bold" }>;
  locked?: StringKey;
}

/** Plan §3.2, UI-07. Centers and Certificates («C») join the admin rail in P11.1. */
const DESTINATIONS: Record<UserRole, Destination[]> = {
  learner: [
    { href: "/dashboard", label: "nav.dashboard", icon: SquaresFourIcon },
    { href: "/catalog", label: "nav.catalog", icon: BooksIcon },
    {
      href: "/w",
      label: "nav.workspace",
      icon: KanbanIcon,
      // Which enrollment to open needs the list of enrollments (G-UI-5).
      locked: "nav.workspaceLocked",
    },
    {
      href: "/portfolio",
      label: "nav.portfolio",
      icon: IdentificationBadgeIcon,
    },
    { href: "/settings", label: "nav.settings", icon: GearSixIcon },
  ],
  administrator: [
    { href: "/admin", label: "nav.dashboard", icon: SquaresFourIcon },
    { href: "/admin/users", label: "nav.users", icon: UsersIcon },
    { href: "/admin/content", label: "nav.content", icon: StackIcon },
    { href: "/admin/quotas", label: "nav.quotas", icon: GaugeIcon },
    { href: "/admin/audit", label: "nav.audit", icon: ClipboardTextIcon },
  ],
  proctor: [{ href: "/proctor", label: "nav.proctor", icon: SealCheckIcon }],
};

interface NavRailProps {
  roles: UserRole[];
  /** Always 64 px: the panels of the workspace need the width (§2.4). */
  compact?: boolean;
}

/** 64 or 232 px. The icons are drawn on the server; each role sees its own list. */
export function NavRail({ roles, compact = false }: NavRailProps) {
  return (
    <RailFrame compact={compact}>
      <nav aria-label={en["nav.label"]} className="flex-1">
        {roles.map((role) => (
          <ForRole key={role} role={role}>
            <ul className="grid gap-1">
              {DESTINATIONS[role].map(({ href, label, icon: Icon, locked }) => (
                <NavItem
                  key={href}
                  href={href}
                  label={en[label]}
                  icon={<Icon />}
                  activeIcon={<Icon weight="bold" />}
                  exact={href === ROLE_HOME[role]}
                  lockedReason={locked && en[locked]}
                  lockIcon={locked && <LockSimpleIcon />}
                  compact={compact}
                />
              ))}
            </ul>
          </ForRole>
        ))}
      </nav>
      {!compact && <RailToggle icon={<SidebarSimpleIcon />} />}
    </RailFrame>
  );
}

/** The rail without its items, also shown while the session loads. */
export function RailFrame({
  compact,
  children,
}: {
  compact?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      data-rail={compact ? "compact" : "full"}
      style={{ zIndex: z.rail }}
      className="sticky top-13 flex h-[calc(100dvh-52px)] max-h-full w-16 shrink-0 flex-col gap-1 overflow-y-auto border-r border-line-strong bg-surface py-3 pr-[11px] pl-3 rail-open:w-58"
    >
      {children}
    </div>
  );
}
