import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";

const bannedPackages = [
  {
    name: "framer-motion",
    message: "Use `motion/react` (ADR-034).",
  },
  {
    name: "lucide-react",
    message: "Use `@phosphor-icons/react` (plan §2.6).",
  },
  {
    name: "@phosphor-icons/react",
    allowTypeImports: true,
    message:
      "Import one icon from its own module: `@phosphor-icons/react/dist/ssr/Check` (plan §4.6).",
  },
  ...["@phosphor-icons/react/ssr", "@phosphor-icons/react/dist/ssr"].map(
    (name) => ({
      name,
      message:
        "Import one icon from its own module: `@phosphor-icons/react/dist/ssr/Check` (plan §4.6).",
    }),
  ),
  {
    name: "msw",
    message:
      "Mocks live behind the typed ports in SimEngine (ADR-034, D-UI-04).",
  },
  {
    name: "motion/react",
    importNames: ["useReducedMotion", "useReducedMotionConfig"],
    message:
      "Use `useReducedMotion` from `@/lib/theme/use-reduced-motion`; it also knows the in-app setting (plan §2.7.3).",
  },
];

/** Only the Toast pattern talks to sonner, so that every toast reaches Recent messages. */
const sonnerImport = {
  name: "sonner",
  message: "Use `toast` from `@/components/patterns/toast` (plan §2.9).",
};

const bannedPackagePaths = {
  group: [
    "framer-motion/*",
    "lucide-react/*",
    "msw/*",
    "@phosphor-icons/react/dist/csr/*",
  ],
  message:
    "Banned (ADR-034), or an icon that is not imported from its own SSR module.",
};

const adapterImports = {
  regex: "(^|/)(adapters|fixtures)(/|$)|(^|/)api/(client|ports)(/|$)",
  message:
    "FE-R1: pages, components and features never import adapters, fixtures or ports. Use a hook from lib/api/query.",
};

/** FE-R8: writes live next to their cache keys, where the rollback is declared. */
const queryHooks = {
  name: "@tanstack/react-query",
  importNames: ["useMutation", "useQuery", "useInfiniteQuery"],
  message: "FE-R1, FE-R8: queries and mutations are declared in lib/api/query.",
};

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.{jsx,tsx}"],
    // The jsx-a11y plugin itself is already registered by eslint-config-next.
    rules: jsxA11y.flatConfigs.recommended.rules,
  },
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [...bannedPackages, sonnerImport],
          patterns: [bannedPackagePaths],
        },
      ],
    },
  },
  {
    // A later no-restricted-imports entry replaces the earlier one, so the bans are repeated here.
    files: [
      "src/app/**/*.{ts,tsx}",
      "src/components/**/*.{ts,tsx}",
      "src/features/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [...bannedPackages, sonnerImport, queryHooks],
          patterns: [bannedPackagePaths, adapterImports],
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/api/adapters/http/**"],
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message: "FE-R1: only the HTTP adapter talks to the network.",
        },
      ],
    },
  },
  {
    files: ["src/components/patterns/toast-view.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [...bannedPackages, queryHooks],
          patterns: [bannedPackagePaths, adapterImports],
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    ".next-devtools/**",
    ".next-http/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    "tests/results/**",
    // Vendored agent skills, not application code.
    ".claude/**",
    ".agents/**",
    ".impeccable/**",
  ]),
]);
