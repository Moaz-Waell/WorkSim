/** UI strings, keyed by the dictionary in UI_FRONTEND_PLAN.md §2.10. Filled as screens are built. */
export const en = {
  "app.name": "WorkSim",
  "a11y.skipToMain": "Skip to main content",
  "theme.system": "Theme: System",
  "theme.light": "Theme: Light",
  "theme.dark": "Theme: Dark",
  "action.close": "Close",
  "action.tryAgain": "Try again",
  "state.loading": "Loading…",
  "state.on": "On",
  "state.off": "Off",
  "field.optional": "Optional",
  "field.counterMin": "{count} of at least {min} characters",
  "field.counterMax": "{count} of {max} characters",
  "combobox.search": "Search",
  "combobox.empty": "No matches. Try a shorter search.",
  "key.command": "Command",
  "key.option": "Option",
  "key.shift": "Shift",
  "key.ctrl": "Ctrl",
  "key.alt": "Alt",
} as const satisfies Record<string, string>;

export type StringKey = keyof typeof en;
