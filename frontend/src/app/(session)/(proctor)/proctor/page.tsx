import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Proctor Portal" };

/** S-52 is built in P11.2. */
export default function ProctorPage() {
  return <ScreenTitle name="Proctor Portal" />;
}
