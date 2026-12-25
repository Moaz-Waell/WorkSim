import type { ReactNode } from "react";

import {
  Accent,
  Illustration,
  Line,
  type IllustrationProps,
} from "./illustration";

export type ProductKind =
  "parcel" | "meal" | "calendar" | "receipt" | "books" | "ticket";

type Point = readonly [x: number, y: number, z: number];

/** Isometric: x runs down to the right, y down to the left, z up. */
const at = ([x, y, z]: Point) =>
  `${(180 + (x - y) * 0.866).toFixed(1)} ${(150 + (x + y) * 0.5 - z).toFixed(1)}`;
const open = (...points: Point[]) => `M${points.map(at).join("L")}`;
const closed = (...points: Point[]) => `${open(...points)}z`;

interface BoxProps {
  /** The far corner on the ground. */
  from: Point;
  size: readonly [width: number, depth: number, height: number];
  order?: number;
}

/** A solid box. Its fill hides what stands behind it. */
function Box({ from: [x, y, z], size: [w, d, h], order }: BoxProps) {
  const [right, front, top] = [x + w, y + d, z + h];
  const outline = closed(
    [x, y, top],
    [right, y, top],
    [right, y, z],
    [right, front, z],
    [x, front, z],
    [x, front, top],
  );
  return (
    <>
      <path d={outline} fill="var(--surface)" stroke="none" />
      <Line
        d={`${outline}${open([x, front, top], [right, front, top], [right, y, top])}${open([right, front, top], [right, front, z])}`}
        order={order}
      />
    </>
  );
}

/** What the simulated product is about. It stands in front of the screen. */
const PARTS: Record<ProductKind, ReactNode> = {
  // Taped, with a label on the side.
  parcel: (
    <>
      <Box from={[0, -8, 0]} size={[52, 44, 36]} order={3} />
      <Line
        d={`${open([22, -8, 36], [22, 36, 36], [22, 36, 24])}${open([30, -8, 36], [30, 36, 36], [30, 36, 24], [22, 36, 24])}`}
        order={4}
      />
      <Line
        d={`${closed([52, 4, 24], [52, 24, 24], [52, 24, 10], [52, 4, 10])}${open([52, 8, 17], [52, 20, 17])}`}
        order={5}
      />
    </>
  ),
  // A paper bag and a flat box.
  meal: (
    <>
      <Box from={[4, -22, 0]} size={[30, 24, 44]} order={3} />
      <Line
        d={`${open([12, -10, 44], [12, -10, 54], [26, -10, 54], [26, -10, 44])}${open([4, 2, 36], [34, 2, 36], [34, -22, 36])}`}
        order={4}
      />
      <Box from={[14, 14, 0]} size={[46, 42, 7]} order={5} />
      <Line
        d={`${closed([22, 22, 7], [52, 22, 7], [52, 48, 7], [22, 48, 7])}`}
        order={6}
      />
    </>
  ),
  // One day has a cross.
  calendar: (
    <>
      <Box from={[-8, -14, 0]} size={[72, 60, 6]} order={3} />
      <Line
        d={[1, 2, 3]
          .map((column) =>
            open([-8 + column * 18, 0, 6], [-8 + column * 18, 46, 6]),
          )
          .concat(
            [0, 15.3, 30.6].map((row) => open([-8, row, 6], [64, row, 6])),
          )
          .join("")}
        order={4}
      />
      <Line
        d={`${open([37, 18.5, 6], [37, 27.5, 6])}${open([32, 23, 6], [42, 23, 6])}`}
        order={5}
      />
    </>
  ),
  // A slip with a torn edge, and coins.
  receipt: (
    <>
      <path
        d={closed([0, -16, 2], [40, -16, 2], [40, 56, 2], [0, 56, 2])}
        fill="var(--surface)"
        stroke="none"
      />
      <Line
        d={closed(
          [0, -16, 2],
          [40, -16, 2],
          [40, 52, 2],
          [34, 57, 2],
          [27, 52, 2],
          [20, 57, 2],
          [13, 52, 2],
          [6, 57, 2],
          [0, 52, 2],
        )}
        order={3}
      />
      <Line
        d={`${[-4, 8, 20].map((y) => `${open([7, y, 2], [22, y, 2])}${open([29, y, 2], [34, y, 2])}`).join("")}${open([7, 34, 2], [34, 34, 2])}${open([20, 42, 2], [34, 42, 2])}`}
        order={4}
      />
      <Box from={[52, -6, 0]} size={[18, 18, 6]} order={5} />
      <Box from={[53, -5, 6]} size={[18, 18, 6]} order={6} />
    </>
  ),
  // Three on a stack.
  books: (
    <>
      <Box from={[-4, -10, 0]} size={[60, 44, 12]} order={3} />
      <Box from={[0, -8, 12]} size={[52, 42, 10]} order={4} />
      <Box from={[2, -12, 22]} size={[50, 40, 13]} order={5} />
      <Line
        d={`${open([2, 28, 32], [48, 28, 32])}${open([2, 28, 25], [48, 28, 25])}${open([0, 34, 17], [48, 34, 17])}${open([-4, 34, 6], [52, 34, 6])}${closed([12, -4, 35], [40, -4, 35], [40, 6, 35], [12, 6, 35])}`}
        order={6}
      />
    </>
  ),
  // Two admissions, with the stub to tear off.
  ticket: (
    <>
      <Box from={[2, -22, 0]} size={[68, 30, 3]} order={3} />
      <Box from={[-8, 18, 0]} size={[76, 34, 4]} order={4} />
      <Line
        d={[20, 26, 32, 38, 44]
          .map((y) => open([44, y, 4], [44, y + 3, 4]))
          .join("")}
        order={5}
      />
      <Line
        d={`${open([0, 26, 4], [34, 26, 4])}${open([0, 33, 4], [24, 33, 4])}${closed([51, 26, 4], [61, 26, 4], [61, 44, 4], [51, 44, 4])}`}
        order={6}
      />
    </>
  ),
};

/** For a domain without a part of its own: a closed folder. */
const NEUTRAL = (
  <>
    <Box from={[-4, -10, 0]} size={[62, 50, 8]} order={3} />
    <Line
      d={closed([6, 0, 8], [34, 0, 8], [34, 12, 8], [6, 12, 8])}
      order={4}
    />
  </>
);

interface ProductDrawingProps extends IllustrationProps {
  kind?: ProductKind;
}

/** The simulated product (S-22): its screen on a drawing board, with one part per domain. */
export function ProductDrawing({ kind, ...props }: ProductDrawingProps) {
  return (
    <Illustration size={[360, 240]} {...props}>
      <Box from={[-84, -70, -8]} size={[168, 140, 8]} />
      <Line
        d={`${open([-64, 60, 0], [74, 60, 0])}${open([-64, 57, 0], [-64, 63, 0])}${open([74, 57, 0], [74, 63, 0])}`}
        order={1}
      />
      <g data-screen>
        <Box from={[-72, -56, 0]} size={[98, 6, 64]} order={1} />
        <Line
          d={`${open([-72, -50, 53], [26, -50, 53])}${open([-46, -50, 53], [-46, -50, 0])}${[44, 34, 24].map((z) => open([-66, -50, z], [-52, -50, z])).join("")}`}
          order={2}
        />
        <Line
          d={[
            [38, 48],
            [22, 32],
            [6, 16],
          ]
            .map(([low, high]) =>
              closed(
                [-40, -50, high!],
                [18, -50, high!],
                [18, -50, low!],
                [-40, -50, low!],
              ),
            )
            .join("")}
          order={3}
        />
        <Accent cx={171.3} cy={37} r={3} />
      </g>
      <g data-product={kind ?? "neutral"}>{kind ? PARTS[kind] : NEUTRAL}</g>
    </Illustration>
  );
}
