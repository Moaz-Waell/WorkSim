import type { Metadata } from "next";

import { Dashboard } from "@/features/dashboard/dashboard";
import { DRAWINGS } from "@/features/dashboard/drawings";

export const metadata: Metadata = { title: "Dashboard" };

/** S-20 */
export default function DashboardPage() {
  return <Dashboard drawings={DRAWINGS} />;
}
