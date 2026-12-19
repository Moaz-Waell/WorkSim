import type { AgentRole } from "@/lib/api/contracts";

import { caliper } from "./caliper";
import { dot, glyph, type Glyph } from "./glyph";

/** Drafting symbols for the seven agent roles (§2.6). */
export const ROLE_GLYPHS: Record<AgentRole, Glyph> = {
  // A milestone diamond on a timeline.
  project_manager: glyph(
    <path d="M2 12h5M17 12h5M4 9.5v5M20 9.5v5M12 7l5 5-5 5-5-5z" />,
  ),
  // Stacked backlog sheets.
  product_owner: glyph(
    <path d="M3.5 10h12v11h-12zM6.5 10V7h12v11h-3M9.5 7V4h12v11h-3M6.5 14h6M6.5 17h4" />,
  ),
  // A cycle arc with a tick.
  scrum_master: glyph(
    <path d="M20 12a8 8 0 1 1-2.6-5.9M17.6 2.6v3.6H14M8.5 12.3l2.5 2.5 4.6-5" />,
  ),
  // Dividers.
  tech_lead: glyph(
    <>
      <circle cx={12} cy={5} r={2} />
      <path d="M12 3V1.5M11.2 6.9 5.5 21.5M12.8 6.9l5.7 14.6M8 15.2c2.6 1.2 5.4 1.2 8 0" />
    </>,
  ),
  // Angle brackets.
  peer_developer: glyph(
    <path d="M7.5 6.5 2 12l5.5 5.5M16.5 6.5 22 12l-5.5 5.5M13.6 5l-3.2 14" />,
  ),
  qa_automation: glyph(caliper),
  // A lantern whose flame is a question hook.
  technical_mentor: glyph(
    <>
      <path d="M9 5a3 3 0 0 1 6 0M8 8l1-3h6l1 3M6.5 8h11v11h-11zM5 22h14M8 19v3M16 19v3" />
      <path d="M10.4 12a1.6 1.6 0 1 1 2.5 1.3c-.6.4-.9.7-.9 1.3" />
      {dot(12, 16.8)}
    </>,
  ),
};
