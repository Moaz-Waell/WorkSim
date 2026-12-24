import type { Metadata } from "next";

import { LinkAccountForm } from "@/features/auth/link-account-form";

export const metadata: Metadata = {
  title: "Link your Google account",
  robots: { index: false },
};

/** S-15 */
export default function LinkAccountPage() {
  return <LinkAccountForm />;
}
