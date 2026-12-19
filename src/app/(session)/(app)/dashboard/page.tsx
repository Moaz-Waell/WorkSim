import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Dashboard" };

/** S-20 is built in P2.1. */
export default function DashboardPage() {
  return <ScreenTitle name="Dashboard" />;
}
