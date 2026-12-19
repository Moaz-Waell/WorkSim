import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Users" };

/** S-61 is built in P10.1. */
export default function UsersPage() {
  return <ScreenTitle name="Users" />;
}
