/**
 * Import boundaries from UI_FRONTEND_PLAN.md §4.2.
 * @type {import('dependency-cruiser').IConfiguration}
 */
module.exports = {
  forbidden: [
    {
      name: "fe-r1-no-adapters-in-ui",
      comment:
        "FE-R1: pages and components use feature hooks, never the API adapters or fixtures.",
      severity: "error",
      from: {
        path: ["^src/app/", "^src/components/", "^src/features/.+/components/"],
      },
      to: { path: ["^src/lib/api/adapters/", "/fixtures/"] },
    },
    {
      name: "contracts-import-nothing-from-app",
      comment:
        "FE-R3: contracts are the leaf layer. They may only import other contracts.",
      severity: "error",
      from: { path: "^src/lib/api/contracts/" },
      to: { path: "^src/", pathNot: "^src/lib/api/contracts/" },
    },
    {
      name: "fe-r7-dev-tools-stay-in-dev",
      comment:
        "FE-R7: product code never uses the dev-only pages or the stylesheet parser behind them.",
      severity: "error",
      from: { path: "^src/", pathNot: "^src/app/dev/" },
      to: { path: ["^src/app/dev/", "^src/design/parse-tokens"] },
    },
    {
      name: "no-circular",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "not-to-unresolvable",
      comment:
        "A path that does not resolve would silently escape the rules above.",
      severity: "error",
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    // Type-only imports count as boundary crossings too.
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
    },
  },
};
