/** UI strings, keyed by the dictionary in UI_FRONTEND_PLAN.md §2.10. Filled as screens are built. */
export const en = {
  "app.name": "WorkSim",
  "a11y.skipToMain": "Skip to main content",
  "theme.system": "Theme: System",
  "theme.light": "Theme: Light",
  "theme.dark": "Theme: Dark",
} as const satisfies Record<string, string>;

export type StringKey = keyof typeof en;
