import type { ReactNode } from "react";

import { AccountThemeSync } from "@/components/patterns/account-theme-sync";
import { en, type StringKey } from "@/content/strings/en";
import { ViewportSheet } from "@/design/illustrations/viewport-sheet";

import { AccountBanners } from "./account-banners";
import { NavRail } from "./nav-rail";
import { PendingShell } from "./pending-shell";
import { SessionGuard } from "./session-guard";
import { SystemLink, SystemMessage } from "./system-message";
import { TopBar } from "./top-bar";
import { ViewportGuard } from "./viewport-guard";

/** S-72 (UI-10). */
const tooSmall = (
  <main id="main" tabIndex={-1} className="px-6 py-12 max-md:px-4">
    <SystemMessage
      illustration={<ViewportSheet />}
      message={en["system.viewport"]}
    >
      <SystemLink href="/dashboard" variant="primary">
        {en["action.openDashboard"]}
      </SystemLink>
      <SystemLink href="/portfolio">{en["action.viewPortfolio"]}</SystemLink>
    </SystemMessage>
  </main>
);

/** One screen high: the panels scroll, the page does not. */
export function WorkspaceShell({ children }: { children: ReactNode }) {
  return (
    <SessionGuard allow={["learner"]} pending={<PendingShell compact />}>
      <AccountThemeSync />
      {/* The banners take their height from the panels, so the page still does not scroll. */}
      <div className="flex min-h-dvh flex-col [@media(min-width:1280px)_and_(min-height:720px)]:h-dvh">
        <TopBar />
        <AccountBanners />
        <ViewportGuard tooSmall={tooSmall}>
          <div className="flex h-full">
            <NavRail roles={["learner"]} compact />
            <div className="flex min-w-0 flex-1 flex-col">
              <main
                id="main"
                tabIndex={-1}
                className="flex min-h-0 flex-1 flex-col"
              >
                {children}
              </main>
              <StatusBar />
            </div>
          </div>
        </ViewportGuard>
      </div>
    </SessionGuard>
  );
}

const STATUS_ITEMS: StringKey[] = [
  "statusBar.sprint",
  "statusBar.clock",
  "statusBar.shift",
  "statusBar.autosave",
  "statusBar.main",
  "statusBar.connection",
];

/** 28 px (UI-09). P4.1 fills it and makes each item a button. */
function StatusBar() {
  return (
    <section
      aria-label={en["statusBar.label"]}
      className="h-7 shrink-0 border-t border-line-strong bg-surface"
    >
      <dl className="flex h-full divide-x divide-line">
        {STATUS_ITEMS.map((key) => (
          <div key={key} className="flex items-center gap-2 px-4">
            <dt
              className={
                key === "statusBar.main"
                  ? "type-mono-sm text-ink-muted"
                  : "type-label text-ink-muted"
              }
            >
              {en[key]}
            </dt>
            <dd className="type-mono-sm">{en["statusBar.none"]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
