import type { Metadata } from "next";
import type { ReactNode } from "react";

import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "WorkSim",
  description: "Practice software work in a simulated squad.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* Safari leaves plain links out of the Tab order; an explicit tabIndex keeps this one in. */}
        <a href="#main" tabIndex={0}>
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
