import type { KanbanColumn } from "@/lib/api/contracts";

import { caliper } from "./caliper";
import { glyph, type Glyph } from "./glyph";

/** The six board columns (§2.6). */
export const COLUMN_GLYPHS: Record<KanbanColumn, Glyph> = {
  // A stack.
  backlog: glyph(
    <path d="m12 3 9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5" />,
  ),
  // A pin.
  to_do: glyph(<path d="M8 3h8M9.5 3v6L6 14h12l-3.5-5V3M12 14v7.5" />),
  // A pencil.
  in_progress: glyph(
    <path d="m3.5 20.5 1.2-4.7L16.5 4 20 7.5 8.2 19.3zM14 6.5l3.5 3.5" />,
  ),
  // A magnifier over a sheet.
  code_review: glyph(
    <>
      <path d="M18 8.5v-6H4v19h6.5M7.5 7h7M7.5 11h3M18.3 18.3 22 22" />
      <circle cx={15.5} cy={15.5} r={4} />
    </>,
  ),
  in_qa: glyph(caliper),
  // A stamp.
  done: glyph(
    <path d="M10 13.5c0-2.2-2-3.2-2-6a4 4 0 0 1 8 0c0 2.8-2 3.8-2 6M4.5 13.5h15v4h-15zM4.5 21.5h15" />,
  ),
};
