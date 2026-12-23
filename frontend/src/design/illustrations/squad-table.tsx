import { ROLE_GLYPHS } from "@/design/glyphs/roles";
import { staggerDelay } from "@/design/motion";
import type { AgentRole } from "@/lib/api/contracts";

import {
  Accent,
  Illustration,
  Line,
  type IllustrationProps,
} from "./illustration";

const CENTRE = { x: 240, y: 162 };
const TILE = 46;

/** Seven seats around the table; the eighth, at the front, is the learner's. */
const SEATS = (Object.keys(ROLE_GLYPHS) as AgentRole[]).map((role, index) => {
  const angle = ((160 + (index * 220) / 6) * Math.PI) / 180;
  const at = (rx: number, ry: number) => ({
    x: Math.round(CENTRE.x + Math.cos(angle) * rx),
    y: Math.round(CENTRE.y + Math.sin(angle) * ry),
  });
  return { role, seat: at(196, 116), edge: at(134, 64) };
});

/** IL-14: the squad around one table, each role as its drafting symbol. */
export function SquadTable(props: IllustrationProps) {
  return (
    <Illustration size={[480, 312]} {...props}>
      <Line d="M106 162a134 64 0 1 0 268 0 134 64 0 1 0-268 0" />
      <Line d="M106 162v10a134 64 0 0 0 268 0v-10" order={1} />
      <Line
        d="m176 152 58-18 34 20-58 18zM262 172l44-14 26 15-44 14zM192 152l30-9M202 158l30-9"
        order={2}
      />
      {SEATS.map(({ role, seat, edge }, index) => {
        const RoleGlyph = ROLE_GLYPHS[role];
        return (
          <g key={role}>
            <Line d={`M${edge.x} ${edge.y}L${seat.x} ${seat.y}`} order={3} />
            <g
              data-seat={role}
              style={{
                animationDelay: `calc(var(--dur-slow) + ${staggerDelay(index) * 2}ms)`,
              }}
              className="motion-safe:group-data-draw/drawing:animate-appear"
            >
              <rect
                x={seat.x - TILE / 2}
                y={seat.y - TILE / 2}
                width={TILE}
                height={TILE}
                rx={6}
                fill="var(--surface)"
              />
              <RoleGlyph x={seat.x - 14} y={seat.y - 14} size={28} />
            </g>
          </g>
        );
      })}
      <Line
        d="M240 236v20M220 278a20 20 0 1 0 40 0 20 20 0 1 0-40 0"
        order={4}
      />
      <Accent cx={240} cy={278} r={6} />
    </Illustration>
  );
}
