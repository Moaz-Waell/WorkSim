import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Portfolio" };

/** S-29 is built in P9.3. */
export default function PortfolioPage() {
  return <ScreenTitle name="Portfolio" />;
}
