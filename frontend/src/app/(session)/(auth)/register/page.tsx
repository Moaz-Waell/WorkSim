import type { Metadata } from "next";

import { en } from "@/content/strings/en";
import { RegisterForm } from "@/features/auth/register-form";
import { ForgetSession } from "@/features/shell/forget-session";
import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Register" };

/** S-11 */
export default function RegisterPage() {
  return (
    <>
      <ForgetSession />
      <ScreenTitle name={en["auth.register.title"]} />
      <RegisterForm />
    </>
  );
}
