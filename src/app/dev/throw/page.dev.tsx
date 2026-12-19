import type { Metadata } from "next";

import { Thrower } from "./thrower";

export const metadata: Metadata = { title: "Throw" };

/** Development only (FE-R7): an error in the browser, for S-71. */
export default function ThrowPage() {
  return (
    <main id="main" tabIndex={-1} className="p-6">
      <Thrower />
    </main>
  );
}
