import { CatmullRomCurve3, Vector3 } from "three";

import {
  LIFT,
  ORIGIN,
  SHEET,
  STATIONS,
  UNIT,
  type Point,
} from "@/design/illustrations/sprint-machine";

import { HEADROOM } from "./scene-progress";

/** The table has z up; three.js has y up. */
export const toScene = ([x, y, z = 0]: Point): [number, number, number] => [
  x,
  z,
  y,
];

export const CARD = { width: 3, depth: 2.2, height: 0.12 };

const path = new CatmullRomCurve3(
  STATIONS.map(({ x, y, h }) => new Vector3(...toScene([x, y, h + LIFT]))),
);

/** The point under the card's middle. Whole places are exactly over the plinths. */
export const cardAt = (place: number, target = new Vector3()) =>
  path.getPoint(
    Math.min(Math.max(place / (STATIONS.length - 1), 0), 1),
    target,
  );

/**
 * The view of the poster: an isometric camera that looks along (−1, −1, −1). Its frame is
 * set so that a point of the table lands on the pixel where `project` draws it, below the
 * room for the card.
 */
export function posterFrame() {
  // One unit along an axis is √(2/3) long in this view, and UNIT pixels on the sheet.
  const scale = UNIT * Math.sqrt(3 / 2);
  return {
    left: -ORIGIN.x / scale,
    right: (SHEET.width - ORIGIN.x) / scale,
    top: (ORIGIN.y + HEADROOM) / scale,
    bottom: (ORIGIN.y - SHEET.height) / scale,
    near: 0.1,
    far: 100,
  };
}
