import type { Metadata } from "next";
import type { ReactNode } from "react";

import { MotionProvider } from "@/components/patterns/motion-provider";
import { QueryProvider } from "@/lib/api/query/query-provider";
import { ThemeSync } from "@/components/patterns/theme-sync";
import { ThemeToggle } from "@/components/patterns/theme-toggle";
import { Toaster } from "@/components/patterns/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { en } from "@/content/strings/en";
import { themeScript } from "@/lib/theme/theme-script";
import "@/styles/globals.css";

import { fontVariables } from "./fonts";

export const metadata: Metadata = {
  title: "WorkSim",
  description: "Practice software work in a simulated squad.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The inline script adds the theme to <html> before React sees it.
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <QueryProvider>
          <MotionProvider>
            <TooltipProvider>
              <ThemeSync />
              {/* Safari leaves plain links out of the Tab order; an explicit tabIndex keeps this one in. */}
              <a
                href="#main"
                tabIndex={0}
                className="sr-only text-primary underline focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:bg-surface-raised focus:px-3 focus:py-2"
              >
                {en["a11y.skipToMain"]}
              </a>
              {/* Placeholder. P0.6 replaces it with the real shells. */}
              <header className="flex h-13 items-center justify-between border-b border-line-strong bg-surface px-6">
                <span className="type-heading-lg">{en["app.name"]}</span>
                <ThemeToggle />
              </header>
              {children}
              <Toaster />
            </TooltipProvider>
          </MotionProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
