/** Class lists shared by several primitives. */

/** Text fields and the triggers of Select and Combobox. */
export const controlStyles =
  "type-body w-full min-w-0 rounded-sm border border-line-input bg-surface text-ink " +
  "placeholder:text-ink-subtle hover:border-ink-muted " +
  "aria-invalid:border-danger aria-invalid:shadow-[inset_0_0_0_1px_var(--danger)] " +
  "disabled:border-line disabled:bg-surface-sunken disabled:text-ink-subtle";

export type ControlSize = "md" | "lg";

export const controlHeights: Record<ControlSize, string> = {
  md: "h-8 px-2.5",
  lg: "h-10 px-3",
};

/** Floating panels: popovers, lists and tooltips. Elevation draws the Night hairline. */
export const floatingStyles =
  "rounded-md bg-surface-raised text-ink shadow-elev-2";

/** One row of a Select or Combobox list. */
export const optionStyles =
  "type-body relative flex min-h-8 cursor-default items-center rounded-sm py-1.5 pr-8 pl-2 select-none " +
  "hover:bg-surface-sunken data-highlighted:bg-surface-sunken data-[selected=true]:bg-surface-sunken " +
  "aria-disabled:bg-transparent aria-disabled:text-ink-subtle";
