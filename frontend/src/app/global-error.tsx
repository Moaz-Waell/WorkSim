"use client";

import {
  ErrorBoundaryView,
  type BoundaryProps,
} from "@/features/shell/error-boundary";
import { themeScript } from "@/lib/theme/theme-script";
import "@/styles/globals.css";

import { fontVariables } from "./fonts";

/** S-71 when the root layout itself fails: it replaces the whole document. */
export default function GlobalError(props: BoundaryProps) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <title>Something went wrong · WorkSim</title>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <main id="main" tabIndex={-1} className="px-6 py-12 max-md:px-4">
          <ErrorBoundaryView {...props} />
        </main>
      </body>
    </html>
  );
}
