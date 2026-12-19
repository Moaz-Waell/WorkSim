import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Admin dashboard" };

/** S-60 is built in P10.1. */
export default function AdminPage() {
  return <ScreenTitle name="Dashboard" />;
}
