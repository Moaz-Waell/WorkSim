import path from "node:path";

import type { NextConfig } from "next";

// FE-R7: "*.dev.tsx" files are pages only in dev-tools builds, so a normal build has no
// /dev routes at all. Those builds get their own folder and tsconfig, which lets the
// Playwright run keep one next to the production build.
const devTools = process.env.NEXT_PUBLIC_DEV_TOOLS === "1";
const separateBuild = process.env.WORKSIM_SEPARATE_DEV_TOOLS_BUILD === "1";

const nextConfig: NextConfig = {
  // Pin the workspace root so a stray lockfile in a parent folder is never picked up.
  turbopack: { root: path.resolve(import.meta.dirname) },
  pageExtensions: devTools ? ["dev.tsx", "tsx", "ts"] : ["tsx", "ts"],
  ...(separateBuild && {
    distDir: ".next-devtools",
    typescript: { tsconfigPath: "tsconfig.devtools.json" },
  }),
};

export default nextConfig;
