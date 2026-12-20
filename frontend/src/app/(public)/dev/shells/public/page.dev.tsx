import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Public shell" };

/** Development only (FE-R7): the public shell has no page of its own before P9.2. */
export default function PublicShellPage() {
  return <ScreenTitle name="Public shell" />;
}
