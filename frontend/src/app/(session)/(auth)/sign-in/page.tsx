import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Sign in" };

/** S-10 is built in P1.3. */
export default function SignInPage() {
  return <ScreenTitle name="Sign in" />;
}
