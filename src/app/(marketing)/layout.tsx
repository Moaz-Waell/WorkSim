import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/patterns/theme-toggle";
import { BarFrame } from "@/features/shell/bar-frame";

/** The landing header and footer of S-01 are built in P1.1. */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <BarFrame>
        <ThemeToggle />
      </BarFrame>
      {children}
    </>
  );
}
