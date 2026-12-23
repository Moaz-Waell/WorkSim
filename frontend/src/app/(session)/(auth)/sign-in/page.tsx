import type { Metadata } from "next";

import { en } from "@/content/strings/en";
import { SignInForm } from "@/features/auth/sign-in-form";
import { ForgetSession } from "@/features/shell/forget-session";
import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Sign in" };

/** S-10 */
export default function SignInPage() {
  return (
    <>
      <ForgetSession />
      <ScreenTitle name={en["auth.signIn.title"]} />
      <SignInForm />
    </>
  );
}
