import type { Metadata } from "next";

import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";
import { ForgetSession } from "@/features/shell/forget-session";

export const metadata: Metadata = { title: "Reset your password" };

/** S-13 */
export default function ForgotPasswordPage() {
  return (
    <>
      <ForgetSession />
      <ForgotPasswordForm />
    </>
  );
}
