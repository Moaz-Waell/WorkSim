import type { ReactNode } from "react";

import { Wordmark } from "@/design/glyphs/brand";
import { z } from "@/design/z";

interface BarFrameProps {
  logo?: ReactNode;
  children?: ReactNode;
}

/** The bar on top of every page: 52 px, the logo on the left, controls on the right. */
export function BarFrame({ logo = <Wordmark />, children }: BarFrameProps) {
  return (
    <header
      style={{ zIndex: z.topbar }}
      className="sticky top-0 flex h-13 shrink-0 items-center justify-between gap-4 border-b border-line-strong bg-surface px-6 max-md:px-4"
    >
      {logo}
      {children && <div className="flex items-center gap-2">{children}</div>}
    </header>
  );
}
