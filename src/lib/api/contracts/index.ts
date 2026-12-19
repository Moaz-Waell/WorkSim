/** Which adapter serves the API ports. Selected by NEXT_PUBLIC_API_MODE (ADR-034). */
export type ApiMode = "mock" | "http";

/** CD-03 `ui_theme`. */
export type UiTheme = "system" | "light" | "dark";

// The other enums, DTOs and errors (CD-03, CD-28) are added here in P0.5.
