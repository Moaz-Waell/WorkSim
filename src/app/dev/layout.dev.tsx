import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/patterns/theme-toggle";
import { AppProviders } from "@/features/shell/app-providers";
import { BarFrame } from "@/features/shell/bar-frame";

/** Development only (FE-R7): the team's own pages, which belong to no shell. */
export default function DevLayout({ children }: { children: ReactNode }) {
  return (
    <AppProviders>
      <BarFrame>
        <ThemeToggle />
      </BarFrame>
      {children}
    </AppProviders>
  );
}
