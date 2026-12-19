import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Settings" };

/** S-28 is built in P9.1. */
export default function SettingsPage() {
  return <ScreenTitle name="Settings" />;
}
