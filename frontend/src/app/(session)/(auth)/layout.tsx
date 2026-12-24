import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/patterns/theme-toggle";
import { en } from "@/content/strings/en";
import { AuthPanel } from "@/features/auth/auth-panel";
import { BarFrame } from "@/features/shell/bar-frame";
import { PublicLogo } from "@/features/shell/system-shell";

/**
 * Form on the left, a quiet drafting sheet on the right (§3.4). Pages that start over for a
 * visitor add `ForgetSession` themselves: the ones about verifying an email have a session,
 * and linking an account forgets the last user when it succeeds.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <BarFrame logo={<PublicLogo />}>
        <ThemeToggle />
      </BarFrame>
      <div className="grid flex-1 lg:grid-cols-[488px_minmax(0,1fr)]">
        <main id="main" tabIndex={-1} className="px-6 py-12 max-md:px-4">
          <div className="mx-auto grid w-full max-w-110 gap-8">
            <noscript>
              <p className="border border-line-strong bg-warning-soft px-3 py-2">
                {en["auth.needsJavaScript"]}
              </p>
            </noscript>
            {children}
          </div>
        </main>
        <AuthPanel />
      </div>
    </div>
  );
}
