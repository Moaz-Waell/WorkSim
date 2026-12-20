import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Register" };

/** S-11 is built in P1.3. */
export default function RegisterPage() {
  return <ScreenTitle name="Register" />;
}
