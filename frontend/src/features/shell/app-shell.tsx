import type { ReactNode } from "react";

import { AccountThemeSync } from "@/components/patterns/account-theme-sync";
import type { UserRole } from "@/lib/api/contracts";

import { AccountBanners } from "./account-banners";
import { NavRail } from "./nav-rail";
import { PendingShell } from "./pending-shell";
import { SessionGuard } from "./session-guard";
import { TopBar } from "./top-bar";

interface AppShellProps {
  /** The roles that may see these pages. */
  allow: UserRole[];
  children: ReactNode;
}

/** Top bar, navigation rail and content, for every page behind sign-in (UI-01). */
export function AppShell({ allow, children }: AppShellProps) {
  return (
    <SessionGuard allow={allow} pending={<PendingShell />}>
      <AccountThemeSync />
      <TopBar />
      <AccountBanners />
      <div className="flex">
        <NavRail roles={allow} />
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-6">
          {children}
        </main>
      </div>
    </SessionGuard>
  );
}
