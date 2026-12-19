/** UI strings, keyed by the dictionary in UI_FRONTEND_PLAN.md §2.10. Filled as screens are built. */
export const en = {} as const satisfies Record<string, string>;

export type StringKey = keyof typeof en;
