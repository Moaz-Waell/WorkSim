import type { Metadata } from "next";

import { ResetPasswordForm } from "@/features/auth/reset-password-form";

/** The address holds a token, so no other page may learn it (R11). */
export const metadata: Metadata = {
  title: "Choose a new password",
  referrer: "no-referrer",
  robots: { index: false },
};

/** S-14 */
export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
