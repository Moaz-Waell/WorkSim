import type { Metadata } from "next";
import type { ReactNode } from "react";

import { ThemeSync } from "@/components/patterns/theme-sync";
import { en } from "@/content/strings/en";
import { themeScript } from "@/lib/theme/theme-script";
import "@/styles/globals.css";

import { fontVariables } from "./fonts";

export const metadata: Metadata = {
  title: { default: "WorkSim", template: "%s · WorkSim" },
  description: "Practice software work in a simulated squad.",
};

/**
 * What every page needs, the public ones included, so it stays small (§4.6). Data, toasts
 * and dialogs are in the layouts of the route groups that use them.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The inline script adds the theme to <html> before React sees it.
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ThemeSync />
        {/* Safari leaves plain links out of the Tab order; an explicit tabIndex keeps this one in. */}
        <a
          href="#main"
          tabIndex={0}
          className="sr-only z-70 text-primary underline focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:bg-surface-raised focus:px-3 focus:py-2"
        >
          {en["a11y.skipToMain"]}
        </a>
        {children}
      </body>
    </html>
  );
}
