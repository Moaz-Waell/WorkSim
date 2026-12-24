import path from "node:path";

import type { NextConfig } from "next";

// FE-R7: "*.dev.tsx" files are pages only in dev-tools builds, so a normal build has no
// /dev routes at all.
const devTools = process.env.NEXT_PUBLIC_DEV_TOOLS === "1";
// "devtools" or "http": a build with its own folder and tsconfig, next to the production
// build. Playwright tests the first, the budget check measures the second.
const variant = process.env.WORKSIM_BUILD_VARIANT;

const nextConfig: NextConfig = {
  // Pin the workspace root so a stray lockfile in a parent folder is never picked up.
  turbopack: { root: path.resolve(import.meta.dirname) },
  pageExtensions: devTools ? ["dev.tsx", "tsx", "ts"] : ["tsx", "ts"],
  // The address of these pages carries a one-time token. Their <meta name="referrer"> comes too
  // late for the page's own scripts and styles, which would send it on as the referrer.
  headers: () =>
    ["/verify-email/confirm", "/reset-password"].map((source) => ({
      source,
      headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
    })),
  ...(variant && {
    distDir: `.next-${variant}`,
    typescript: { tsconfigPath: `tsconfig.${variant}.json` },
  }),
};

export default nextConfig;
