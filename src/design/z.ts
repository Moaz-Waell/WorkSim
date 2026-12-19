/** The one stacking scale (UI_FRONTEND_PLAN.md §2.5). */
export const z = {
  base: 0,
  sticky: 10,
  rail: 20,
  topbar: 30,
  dropdown: 40,
  sheet: 50,
  modal: 60,
  toast: 70,
  tooltip: 80,
  devTools: 90,
} as const;

export type ZLayer = keyof typeof z;
