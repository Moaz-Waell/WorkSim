import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/patterns/theme-toggle";
import { CornerTicks } from "@/design/drafting/corner-ticks";
import { GridPaper } from "@/design/drafting/grid-paper";
import { BarFrame } from "@/features/shell/bar-frame";
import { PublicLogo } from "@/features/shell/system-shell";
import { ForgetSession } from "@/features/shell/forget-session";

/** Form on the left, a quiet drafting sheet on the right (§3.4). P1.3 fills both. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <ForgetSession />
      <BarFrame logo={<PublicLogo />}>
        <ThemeToggle />
      </BarFrame>
      <div className="grid flex-1 lg:grid-cols-[488px_minmax(0,1fr)]">
        <main id="main" tabIndex={-1} className="px-6 py-12 max-md:px-4">
          {children}
        </main>
        <div
          aria-hidden
          className="relative border-l border-line-strong bg-surface p-6 max-lg:hidden"
        >
          <div className="relative size-full border border-line-strong">
            <GridPaper />
            <CornerTicks />
          </div>
        </div>
      </div>
    </div>
  );
}
