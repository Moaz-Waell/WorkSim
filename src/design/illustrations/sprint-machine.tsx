import type { ReactNode } from "react";

import { en } from "@/content/strings/en";
import { COLUMN_GLYPHS } from "@/design/glyphs/columns";
import type { KanbanColumn } from "@/lib/api/contracts";
import { cn } from "@/lib/utils";

/** Pixels per unit of the table. */
const UNIT = 26;
const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;
const ORIGIN = { x: 252, y: 52 };

type Point = readonly [x: number, y: number, z?: number];

const round = (value: number) => Math.round(value * 10) / 10;

/** Isometric projection: x runs to the lower right, y to the lower left, z up. */
const project = ([x, y, z = 0]: Point) => ({
  x: round(ORIGIN.x + (x - y) * COS * UNIT),
  y: round(ORIGIN.y + (x + y) * SIN * UNIT - z * UNIT),
});

const path = (points: Point[], close = false) =>
  points
    .map(project)
    .map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x} ${y}`)
    .join("") + (close ? "Z" : "");

/** Puts flat artwork, drawn in units of the table, onto a horizontal plane. */
function Flat({ at, children }: { at: Point; children: ReactNode }) {
  const { x, y } = project(at);
  const a = round(COS * UNIT * 10) / 10;
  const b = SIN * UNIT;
  return <g transform={`matrix(${a} ${b} ${-a} ${b} ${x} ${y})`}>{children}</g>;
}

interface BoxProps {
  at: Point;
  size: readonly [width: number, depth: number, height: number];
  top?: string;
}

function Box({ at: [x, y, z = 0], size: [w, d, h], top }: BoxProps) {
  const up = z + h;
  return (
    <>
      <path
        d={path(
          [
            [x, y + d, up],
            [x + w, y + d, up],
            [x + w, y + d, z],
            [x, y + d, z],
          ],
          true,
        )}
        fill="var(--surface-sunken)"
      />
      <path
        d={path(
          [
            [x + w, y, up],
            [x + w, y + d, up],
            [x + w, y + d, z],
            [x + w, y, z],
          ],
          true,
        )}
        fill="var(--canvas)"
      />
      <path
        d={path(
          [
            [x, y, up],
            [x + w, y, up],
            [x + w, y + d, up],
            [x, y + d, up],
          ],
          true,
        )}
        fill={top ?? "var(--surface-raised)"}
      />
    </>
  );
}

const TABLE = { width: 12, depth: 9 };

/** The way of a ticket: along the front of the table, and back along the far side. */
const STATIONS: { column: KanbanColumn; x: number; y: number; h: number }[] = [
  { column: "backlog", x: 2, y: 7.1, h: 0.3 },
  { column: "to_do", x: 6, y: 7.1, h: 0.5 },
  { column: "in_progress", x: 10, y: 7.1, h: 0.7 },
  { column: "code_review", x: 10, y: 1.7, h: 0.9 },
  { column: "in_qa", x: 6, y: 1.7, h: 1.1 },
  { column: "done", x: 2, y: 1.7, h: 1.3 },
];
const BACK_TO_FRONT = STATIONS.toSorted((a, b) => a.x + a.y - b.x - b.y);
/** Where the card is. The ways behind it are solid, the ways ahead dashed. */
const CURRENT = 2;

/** A dimension line from one plinth to the next, with its two end ticks. */
function Way({ from, done }: { from: number; done: boolean }) {
  const [a, b] = [STATIONS[from]!, STATIONS[from + 1]!];
  const [dx, dy] = [Math.sign(b.x - a.x), Math.sign(b.y - a.y)];
  const start = [a.x + dx * 1.2, a.y + dy * 1.2] as const;
  const end = [b.x - dx * 1.2, b.y - dy * 1.2] as const;
  const tick = ([x, y]: readonly [number, number]) =>
    path([
      [x - dy * 0.3, y - dx * 0.3],
      [x + dy * 0.3, y + dx * 0.3],
    ]);
  const tip = path([
    [end[0] - dx * 0.4 - dy * 0.2, end[1] - dy * 0.4 - dx * 0.2],
    end,
    [end[0] - dx * 0.4 + dy * 0.2, end[1] - dy * 0.4 + dx * 0.2],
  ]);
  return (
    <g fill="none">
      <path d={path([start, end])} strokeDasharray={done ? undefined : "4 4"} />
      <path d={tick(start) + tick(end) + tip} />
    </g>
  );
}

interface SprintMachineProps {
  /** The key on the card, such as "SIM-14". */
  ticketKey: string;
  className?: string;
}

/**
 * The still of the hero, "Sprint Machine" (§2.8.3, 3D-01): a drafting table with a plinth
 * for each column, and one ticket on its way. The 3D scene of P1.2 keeps the composition
 * and falls back to this drawing.
 */
export function SprintMachine({ ticketKey, className }: SprintMachineProps) {
  const card = STATIONS[CURRENT]!;
  const z = card.h + 1.3;
  const edge = TABLE.depth + 1;
  return (
    <svg
      viewBox="0 0 540 420"
      width={540}
      height={420}
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="round"
      role="img"
      aria-label={en["illustration.sprintMachine"]}
      className={cn("h-auto max-w-full text-ink", className)}
    >
      {(
        [
          [11.2, 0.2],
          [0.2, 8.2],
          [11.2, 8.2],
        ] as const
      ).map(([x, y]) => (
        <Box key={`${x} ${y}`} at={[x, y, -3]} size={[0.6, 0.6, 2.6]} />
      ))}
      <Box
        at={[0, 0, -0.4]}
        size={[TABLE.width, TABLE.depth, 0.4]}
        top="var(--surface)"
      />
      {STATIONS.slice(1).map(({ column }, index) => (
        <Way key={column} from={index} done={index < CURRENT} />
      ))}
      {BACK_TO_FRONT.map(({ column, x, y, h }) => {
        const ColumnGlyph = COLUMN_GLYPHS[column];
        return (
          <g key={column} data-station={column}>
            <Box at={[x - 1, y - 1]} size={[2, 2, h]} />
            <Flat at={[x - 0.65, y - 0.65, h]}>
              <ColumnGlyph size={1.3} strokeWidth={1.3} />
            </Flat>
            {/* The way to Code Review comes from the front, so its name stands beside it. */}
            <Flat at={[column === "code_review" ? x + 0.35 : x - 1, y + 1.55]}>
              <text
                fontSize={0.46}
                fill="currentColor"
                stroke="none"
                className="font-mono max-md:hidden"
              >
                {(column === "code_review"
                  ? en[`column.${column}`].split(" ")
                  : [en[`column.${column}`]]
                ).map((line, index) => (
                  <tspan key={line} x={0} dy={index * 0.5}>
                    {line}
                  </tspan>
                ))}
              </text>
            </Flat>
          </g>
        );
      })}

      <path
        d={[
          [card.x - 1, card.y + 1],
          [card.x + 1, card.y + 1],
          [card.x + 1, card.y - 1],
        ]
          .map(([x, y]) =>
            path([
              [x!, y!, card.h],
              [x!, y!, z],
            ]),
          )
          .join("")}
        strokeDasharray="3 4"
      />
      <Box at={[card.x - 1.5, card.y - 1.1, z]} size={[3, 2.2, 0.12]} />
      <Flat at={[card.x - 1.5, card.y - 1.1, z + 0.12]}>
        <text
          x={0.3}
          y={0.75}
          fontSize={0.56}
          fill="currentColor"
          stroke="none"
          className="font-mono"
        >
          {ticketKey}
        </text>
        <path d="M0.3 1.2h2.2M0.3 1.6h1.4" strokeWidth={0.07} fill="none" />
        <circle
          cx={2.55}
          cy={1.75}
          r={0.2}
          fill="var(--signal)"
          stroke="none"
        />
      </Flat>

      <g fill="none">
        <path
          d={
            path([
              [0, edge, -0.4],
              [TABLE.width, edge, -0.4],
            ]) +
            [0, TABLE.width]
              .map((x) =>
                path([
                  [x, edge - 0.6, -0.4],
                  [x, edge + 0.3, -0.4],
                ]),
              )
              .join("")
          }
        />
      </g>
      <Flat at={[0.2, edge + 0.75, -0.4]}>
        <text
          fontSize={0.46}
          fill="currentColor"
          stroke="none"
          className="font-mono max-md:hidden"
        >
          {en["illustration.oneSprint"]}
        </text>
      </Flat>
    </svg>
  );
}
