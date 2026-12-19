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

export const tooltipStyles =
  "type-body flex max-w-72 items-center gap-2 rounded-sm bg-surface-raised px-2 py-1 text-ink shadow-elev-2";

/**
 * Enter and exit of everything that opens above the page (§2.7), for Radix `data-state`.
 * The exit is one step faster than the enter. Reduced motion replaces both by a short
 * crossfade without movement.
 */
const crossfade =
  "motion-reduce:data-[state=open]:animate-crossfade-in motion-reduce:data-[state=closed]:animate-crossfade-out ";

export const overlayMotion = {
  backdrop:
    crossfade +
    "motion-safe:data-[state=open]:animate-backdrop-in motion-safe:data-[state=closed]:animate-backdrop-out",
  dialog:
    crossfade +
    "motion-safe:data-[state=open]:animate-dialog-in motion-safe:data-[state=closed]:animate-dialog-out",
  sheet:
    crossfade +
    "motion-safe:data-[state=open]:animate-sheet-in motion-safe:data-[state=closed]:animate-sheet-out",
  /** Popovers, lists and menus: they come from the control that opens them. */
  floating:
    crossfade +
    "data-[side=bottom]:[--from-y:-4px] data-[side=top]:[--from-y:4px] data-[side=left]:[--from-x:4px] data-[side=right]:[--from-x:-4px] " +
    "motion-safe:data-[state=open]:animate-floating-in motion-safe:data-[state=closed]:animate-floating-out",
} as const;
