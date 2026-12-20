import type { SkeletonVariant } from "@/components/patterns/skeleton";
import type { ThemeName } from "@/design/parse-tokens";
import type { MessageKind } from "@/lib/messages/recent-messages";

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

/** Every section of the page, in order. The visual spec takes one snapshot of each. */
export const SECTIONS = [
  { id: "colour", title: "Colour" },
  { id: "type", title: "Type scale" },
  { id: "radii", title: "Radii" },
  { id: "elevation", title: "Elevation" },
  { id: "button", title: "Button" },
  { id: "input", title: "Input and Textarea" },
  { id: "select", title: "Select" },
  { id: "combobox", title: "Combobox" },
  { id: "checkbox", title: "Checkbox" },
  { id: "switch", title: "Switch" },
  { id: "toggle-group", title: "Toggle group" },
  { id: "tabs", title: "Tabs" },
  { id: "tooltip", title: "Tooltip and Kbd" },
  { id: "popover", title: "Popover" },
  { id: "dialog", title: "Dialog" },
  { id: "sheet", title: "Sheet" },
  { id: "avatar", title: "Avatar" },
  { id: "badge", title: "Badge" },
  { id: "table", title: "Table" },
  { id: "toast", title: "Toast" },
  { id: "banner", title: "Banner" },
  { id: "skeleton", title: "Skeleton" },
  { id: "empty-state", title: "Empty state" },
  { id: "error-state", title: "Error state" },
  { id: "title-block", title: "Title block" },
  { id: "confirm-dialog", title: "Confirm dialogs" },
  { id: "ticket-card", title: "Ticket card" },
  { id: "records", title: "Code, tests and review" },
  { id: "evidence", title: "Incident, shift and metrics" },
  { id: "status", title: "Status chips" },
  { id: "agents", title: "Agents" },
  { id: "glyphs", title: "Glyphs" },
  { id: "drafting", title: "Drafting motifs" },
  { id: "illustrations", title: "Illustrations" },
];

export const TOASTS: { kind: MessageKind; text: string }[] = [
  { kind: "success", text: "PR submitted. The gate is running." },
  { kind: "info", text: "Welcome back. Your simulation has resumed." },
  {
    kind: "warning",
    text: "Can't move SIM-14 to In Progress: you already have 2 tickets in progress (WIP limit). Move one back to To Do first.",
  },
  { kind: "error", text: "The file was not saved. Try again." },
];

export const SKELETONS: { variant: SkeletonVariant; count?: number }[] = [
  { variant: "text" },
  { variant: "card" },
  { variant: "table-row", count: 3 },
  { variant: "board-column", count: 2 },
  { variant: "editor", count: 8 },
];

export const TRACKS = [
  { value: "frontend", label: "Frontend Developer" },
  { value: "backend", label: "Backend Developer" },
];

export const SQUAD_ROLES = [
  { value: "tech_lead", label: "Tech Lead" },
  { value: "scrum_master", label: "Scrum Master" },
  { value: "product_owner", label: "Product Owner" },
];

export const TIME_ZONES = [
  { value: "Africa/Cairo", label: "Africa/Cairo", keywords: ["Egypt"] },
  { value: "Africa/Lagos", label: "Africa/Lagos", keywords: ["Nigeria"] },
  { value: "America/New_York", label: "America/New_York" },
  { value: "America/Sao_Paulo", label: "America/Sao_Paulo" },
  { value: "Asia/Tokyo", label: "Asia/Tokyo", keywords: ["Japan"] },
  { value: "Europe/Berlin", label: "Europe/Berlin", keywords: ["Germany"] },
  { value: "Europe/Paris", label: "Europe/Paris", keywords: ["France"] },
];

export const WEEKDAYS = [
  { value: "mon", short: "Mon", full: "Monday" },
  { value: "tue", short: "Tue", full: "Tuesday" },
  { value: "wed", short: "Wed", full: "Wednesday" },
  { value: "thu", short: "Thu", full: "Thursday" },
  { value: "fri", short: "Fri", full: "Friday" },
  { value: "sat", short: "Sat", full: "Saturday" },
  { value: "sun", short: "Sun", full: "Sunday" },
];

export const TABLE_ROWS = [
  { name: "Ana Souza", role: "Learner", tickets: 12 },
  { name: "Ben Okafor", role: "Learner", tickets: 7 },
  { name: "Chloe Martin", role: "Proctor", tickets: 0 },
  { name: "Dai Tanaka", role: "Learner", tickets: 104 },
  { name: "Elif Kaya", role: "Administrator", tickets: 0 },
];

/** A drawn stand-in for a profile photo, so the page loads no file. */
export const PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="oklch(0.8 0.05 70)"/><circle cx="20" cy="16" r="7" fill="oklch(0.5 0.06 50)"/><path d="M6 40a14 14 0 0 1 28 0z" fill="oklch(0.5 0.06 50)"/></svg>',
)}`;
