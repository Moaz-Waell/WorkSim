import type { Metadata } from "next";

import { ScreenTitle } from "@/features/shell/screen-title";

export const metadata: Metadata = { title: "Catalog" };

/** S-21 is built in P2.2. */
export default function CatalogPage() {
  return <ScreenTitle name="Catalog" />;
}
