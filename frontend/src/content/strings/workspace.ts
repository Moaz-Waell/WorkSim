/** UI strings of the "workspace" area. Only the task that builds this area adds keys. */
export const workspace = {
  "panel.board": "Board",
  "panel.editor": "Editor",
  "panel.console": "Console",
  "panel.chat": "Chat",
  "statusBar.label": "Workspace status",
  "statusBar.sprint": "Sprint",
  "statusBar.clock": "Time",
  "statusBar.shift": "Shift",
  "statusBar.autosave": "Autosave",
  "statusBar.main": "main",
  "statusBar.connection": "Connection",
  "statusBar.none": "—",
} as const satisfies Record<string, string>;
