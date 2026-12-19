import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Content" };

/** S-62 is built in P10.2. */
export default function ContentPage() {
  return <ScreenTitle name="Content" />;
}
