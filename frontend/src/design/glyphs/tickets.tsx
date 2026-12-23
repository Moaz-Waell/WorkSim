import type { TicketType } from "@/lib/api/contracts";

import { dot, glyph, type Glyph } from "./glyph";

/** The four ticket types (§2.6). */
export const TICKET_GLYPHS: Record<TicketType, Glyph> = {
  // A folded sheet.
  story: glyph(
    <path d="M5 2.5h9l5 5v14H5zM14 2.5v5h5M8.5 12.5h7M8.5 16.5h4.5" />,
  ),
  // A line circled with a red pen: the loop overshoots, unlike the "Failed" icon.
  bug: glyph(
    <path d="M21.5 4.5C15.5 1.5 4 3.5 3 11.5c-.8 6 5.5 8.8 10.8 8 5.5-.8 8.6-5 6.7-9.6C18.6 5.6 12.5 4.6 7 7.5M7.5 11.5h9M7.5 15h5" />,
  ),
  // A hazard triangle above a stripe.
  incident: glyph(
    <>
      <path d="m12 2.5 8.5 14h-17zM12 7.5v4.5M4 22l2.5-2.5M9 22l2.5-2.5M14 22l2.5-2.5M19 22l2.5-2.5" />
      {dot(12, 14.2)}
    </>,
  ),
  // A spare part held in brackets.
  buffer: glyph(
    <>
      <path d="M7.5 3.5h-4v17h4M16.5 3.5h4v17h-4" />
      <path d="M8.5 8.5h7v7h-7z" strokeDasharray="2 2.5" />
    </>,
  ),
};
