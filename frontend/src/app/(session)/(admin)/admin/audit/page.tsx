import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Audit log" };

/** S-64 is built in P10.1. */
export default function AuditPage() {
  return <ScreenTitle name="Audit log" />;
}
