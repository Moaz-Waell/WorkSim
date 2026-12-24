import type { Metadata } from "next";

import { VerifyEmail } from "@/features/auth/verify-email";

export const metadata: Metadata = {
  title: "Verify your email",
  robots: { index: false },
};

/** S-12, while the link is on its way. It has a session, so nothing is forgotten here. */
export default function VerifyEmailPage() {
  return <VerifyEmail />;
}
