import type { Metadata } from "next";

import { AccountThemeSync } from "@/components/patterns/account-theme-sync";

import { CatalogProbe } from "./catalog-probe";

/** Development only (FE-R7): one screen on the whole chain from component to mock. */
export const metadata: Metadata = { title: "API · WorkSim" };

export default function ApiPage() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto max-w-[800px] px-6 py-12">
      <AccountThemeSync />
      <h1 className="type-heading-xl">API</h1>
      <p className="mt-2 mb-8 text-ink-muted">
        The seeded catalog, through hook, query, port and mock engine.
      </p>
      <CatalogProbe />
    </main>
  );
}
