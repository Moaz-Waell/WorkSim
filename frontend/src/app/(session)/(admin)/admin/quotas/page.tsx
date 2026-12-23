import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Quotas" };

/** S-63 is built in P10.2. */
export default function QuotasPage() {
  return <ScreenTitle name="Quotas" />;
}
