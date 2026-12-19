import type { ReactNode } from "react";

import { Wordmark } from "@/design/glyphs/brand";

import { BarFrame } from "./bar-frame";

/** The logo of pages without a role. It leads to the landing page. */
export function PublicLogo() {
  return (
    // As with SystemLink, no router: the public pages have no room for it (§4.6).
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a href="/" tabIndex={0} className="inline-flex rounded-sm">
      <Wordmark />
    </a>
  );
}

/** For the public pages, S-70 and S-74: the logo and the content. */
export function SystemShell({ children }: { children: ReactNode }) {
  return (
    <>
      <BarFrame logo={<PublicLogo />} />
      <main id="main" tabIndex={-1} className="px-6 py-12 max-md:px-4">
        {children}
      </main>
    </>
  );
}
