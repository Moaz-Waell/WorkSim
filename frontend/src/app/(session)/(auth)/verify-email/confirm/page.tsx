import type { Metadata } from "next";

import { ConfirmEmail } from "@/features/auth/confirm-email";

/** The address holds a token, so no other page may learn it (R11). */
export const metadata: Metadata = {
  title: "Verify your email",
  referrer: "no-referrer",
  robots: { index: false },
};

/** S-12, behind the link of the email. */
export default function ConfirmEmailPage() {
  return <ConfirmEmail />;
}
