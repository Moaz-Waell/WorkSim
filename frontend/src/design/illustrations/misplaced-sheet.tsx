import { en } from "@/content/strings/en";

import {
  Accent,
  Detail,
  Illustration,
  Line,
  type IllustrationProps,
} from "./illustration";

/** IL-05: a drawing sheet that slipped out of its place. */
export function MisplacedSheet(props: IllustrationProps) {
  return (
    <Illustration {...props}>
      <Detail>
        <path d="M22 12h168v112H22z" strokeDasharray="5 4" />
      </Detail>
      <g transform="rotate(7 130 92)">
        <path d="M44 34h172v112H44z" fill="var(--surface)" stroke="none" />
        <Line d="M44 34h172v112H44z" order={1} />
        <Line d="M44 122h172" order={2} />
        <Line d="M130 50v48M106 74h48" order={3} />
        <Line d="M130 60a14 14 0 1 1 0 28 14 14 0 1 1 0-28" order={4} />
        <Line d="M62 52h20M62 60h12M178 96h20M186 88h12" order={5} />
        <Accent cx={130} cy={74} r={5} />
        <Detail>
          <text
            x={130}
            y={138.5}
            textAnchor="middle"
            fill="currentColor"
            stroke="none"
            className="type-label"
          >
            {en["illustration.sheetNotFound"]}
          </text>
        </Detail>
      </g>
    </Illustration>
  );
}
