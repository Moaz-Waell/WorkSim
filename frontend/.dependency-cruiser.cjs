/**
 * Import boundaries from UI_FRONTEND_PLAN.md §4.2.
 * @type {import('dependency-cruiser').IConfiguration}
 */
module.exports = {
  forbidden: [
    {
      name: "fe-r1-only-the-client-uses-adapters",
      comment:
        "FE-R1: only client.ts chooses an adapter. Screens use hooks, hooks use the ports.",
      severity: "error",
      from: {
        path: "^src/",
        pathNot: [
          "^src/lib/api/adapters/",
          "^src/lib/api/client\\.ts$",
          "^src/lib/api/showcase\\.ts$",
        ],
      },
      to: { path: "^src/lib/api/adapters/" },
    },
    {
      name: "fe-r1-the-showcase-is-read-only",
      comment:
        "§4.3.4: the demo records of the public pages come from the read-only server engine.",
      severity: "error",
      from: { path: "^src/lib/api/showcase\\.ts$" },
      to: {
        path: "^src/lib/api/adapters/",
        pathNot: "^src/lib/api/adapters/mock/server\\.ts$",
      },
    },
    {
      name: "fe-r1-fixtures-stay-in-the-mock",
      comment: "FE-R1, FE-R2: demo data exists only inside the mock adapter.",
      severity: "error",
      from: { path: "^src/", pathNot: "^src/lib/api/adapters/mock/" },
      to: { path: "/fixtures/" },
    },
    {
      name: "fe-r1-screens-use-hooks",
      comment: "FE-R1: pages, components and features never call the ports.",
      severity: "error",
      from: { path: ["^src/app/", "^src/components/", "^src/features/"] },
      to: { path: ["^src/lib/api/client\\.ts$", "^src/lib/api/ports/"] },
    },
    {
      name: "fe-r4-ports-know-only-contracts",
      comment:
        "FE-R4: a port describes CD-28 and nothing of an implementation.",
      severity: "error",
      from: { path: "^src/lib/api/ports/" },
      to: {
        path: "^src/",
        pathNot: ["^src/lib/api/ports/", "^src/lib/api/contracts/"],
      },
    },
    {
      name: "fe-r6-rules-stay-in-the-engine",
      comment:
        "FE-R6: the HTTP adapter carries no business rule and no mock code.",
      severity: "error",
      from: { path: "^src/lib/api/adapters/http/" },
      to: { path: "^src/lib/api/adapters/mock/" },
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
      from: { path: "^src/", pathNot: ["^src/app/dev/", "\\.dev\\.tsx$"] },
      to: {
        path: ["^src/app/dev/", "\\.dev\\.tsx$", "^src/design/parse-tokens"],
      },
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
