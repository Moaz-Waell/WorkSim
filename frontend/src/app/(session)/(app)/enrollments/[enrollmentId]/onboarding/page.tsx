import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Project Genesis" };

/** S-23 is built in P3.1. */
export default function OnboardingPage() {
  return <ScreenTitle name="Project Genesis" />;
}
