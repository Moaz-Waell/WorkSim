import type { ThemeName } from "@/design/parse-tokens";

/** Class names are written out in full so that Tailwind finds them. */

export const THEMES: { theme: ThemeName; label: string }[] = [
  { theme: "light", label: "Paper" },
  { theme: "dark", label: "Blueprint night" },
];

export const TYPE_SPECIMENS = [
  {
    name: "display-2xl",
    className: "type-display-2xl",
    sample: "Work the sprint",
  },
  {
    name: "display-xl",
    className: "type-display-xl",
    sample: "Meet your squad",
  },
  {
    name: "display-lg",
    className: "type-display-lg",
    sample: "Simulation completed",
  },
  { name: "heading-xl", className: "type-heading-xl", sample: "Pull requests" },
  { name: "heading-lg", className: "type-heading-lg", sample: "Review rounds" },
  { name: "heading-md", className: "type-heading-md", sample: "Test console" },
  {
    name: "heading-sm",
    className: "type-heading-sm",
    sample: "Acceptance criteria",
  },
  {
    name: "body-lg",
    className: "type-body-lg",
    sample: "WorkSim records the work itself: diffs, reviews and test results.",
  },
  {
    name: "body",
    className: "type-body",
    sample: "The Tech Lead requested changes. Reply to each blocking comment.",
  },
  {
    name: "body-strong",
    className: "type-body-strong",
    sample: "This cannot be undone.",
  },
  { name: "label", className: "type-label", sample: "Revision" },
  {
    name: "mono",
    className: "type-mono",
    sample: "const revision = main.at(42); // 0O 1lI",
  },
  { name: "mono-sm", className: "type-mono-sm", sample: "main@r42" },
  { name: "numeral-xl", className: "type-numeral-xl", sample: "0123456789" },
];

export const RADII = [
  { name: "xs", className: "rounded-xs", size: "2px" },
  { name: "sm", className: "rounded-sm", size: "4px" },
  { name: "md", className: "rounded-md", size: "6px" },
  { name: "lg", className: "rounded-lg", size: "10px" },
  { name: "pill", className: "rounded-pill", size: "999px" },
];

export const ELEVATIONS = [
  {
    name: "elev-1",
    className: "bg-surface shadow-elev-1",
    use: "Cards at rest",
  },
  {
    name: "elev-2",
    className: "bg-surface-raised shadow-elev-2",
    use: "Popovers, menus",
  },
  {
    name: "elev-3",
    className: "bg-surface-raised shadow-elev-3",
    use: "Dialogs",
  },
  {
    name: "elev-drag",
    className: "bg-surface-raised shadow-elev-drag",
    use: "Lifted board card",
  },
];
