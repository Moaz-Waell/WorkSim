import type { Metadata } from "next";
import { Suspense } from "react";

import { CatalogScreen } from "@/features/catalog/catalog-screen";
import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Catalog" };

/** S-21 */
export default function CatalogPage() {
  return (
    <div className="grid max-w-300 gap-6">
      <ScreenTitle name="Catalog" />
      {/* It reads the address, which is not known when the page is built. */}
      <Suspense fallback={null}>
        <CatalogScreen />
      </Suspense>
    </div>
  );
}
