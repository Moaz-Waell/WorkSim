"use client";

import { useRef } from "react";

import { cn } from "@/lib/utils";

/** The notched edge: 32 teeth between two radii. */
const TEETH = 32;
const EDGE = Array.from({ length: TEETH * 2 }, (_, index) => {
  const angle = (index / (TEETH * 2)) * 2 * Math.PI;
  const radius = index % 2 ? 43.5 : 47;
  const at = (turn: number) => (50 + radius * turn).toFixed(2);
  return `${at(Math.cos(angle))} ${at(Math.sin(angle))}`;
}).join("L");

interface SprintSealProps {
  sprintNo: number;
  /** The sprint has just closed: the seal is stamped onto the sheet (MO-09). */
  arriving?: boolean;
}

/**
 * The seal of a closed sprint (plan §2.8.2): an embossed medallion that leans towards the
 * pointer. It is a drawing and not a control; the text beside it says what it is for.
 */
export function SprintSeal({ sprintNo, arriving = false }: SprintSealProps) {
  const medal = useRef<HTMLSpanElement>(null);
  return (
    <span
      data-seal={sprintNo}
      className={cn(
        "inline-flex size-20 shrink-0",
        arriving && "motion-safe:animate-stamp",
      )}
      onPointerEnter={() => {
        import("./seal-tilt").then(
          ({ startTilt }) => {
            if (medal.current) startTilt(medal.current);
          },
          () => {},
        );
      }}
    >
      <span
        ref={medal}
        className="size-full motion-safe:transition-transform motion-safe:duration-(--dur-fast)"
      >
        <svg viewBox="0 0 100 100" aria-hidden className="size-full">
          <path
            d={`M${EDGE}Z`}
            className="fill-primary-soft stroke-primary"
            strokeWidth={1.5}
          />
          {/* Light from the top left: the lower edge of each ring is in the shade. */}
          <g fill="none" strokeWidth={1.5}>
            <circle cx={50.8} cy={50.8} r={36} className="stroke-surface" />
            <circle cx={50} cy={50} r={36} className="stroke-primary" />
            <circle cx={50.8} cy={50.8} r={26} className="stroke-surface" />
            <circle cx={50} cy={50} r={26} className="stroke-primary" />
            <circle
              cx={50}
              cy={50}
              r={31}
              strokeWidth={4}
              strokeDasharray="1.5 4.99"
              className="stroke-primary"
            />
          </g>
          <g
            textAnchor="middle"
            className="font-display"
            fontSize={30}
            fontWeight={700}
          >
            <text x={50.9} y={61.4} className="fill-surface">
              {sprintNo}
            </text>
            <text x={50} y={60.5} className="fill-primary-soft-fg">
              {sprintNo}
            </text>
          </g>
        </svg>
      </span>
    </span>
  );
}
