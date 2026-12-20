import { en } from "@/content/strings/en";

import {
  Accent,
  Detail,
  Illustration,
  Line,
  type IllustrationProps,
} from "./illustration";

/** IL-13: a desktop screen with its minimum size written on it. */
export function ViewportSheet(props: IllustrationProps) {
  return (
    <Illustration {...props}>
      <Line d="M34 14h152v86H34z" />
      <Line d="M34 28h152" order={1} />
      <Line d="M98 100v14M122 100v14M82 114h56" order={2} />
      <Line d="M34 134h152M34 128v12M186 128v12" order={3} />
      <Line d="M206 14v86M200 14h12M200 100h12" order={4} />
      <Line d="m40 131-6 3 6 3M180 131l6 3-6 3" order={5} />
      <Line d="m203 20 3-6 3 6M203 94l3 6 3-6" order={5} />
      <Accent cx={43} cy={21} r={3} />
      <Detail>
        <text
          x={110}
          y={68}
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          className="type-mono-sm"
        >
          {en["illustration.viewportMinimum"]}
        </text>
      </Detail>
    </Illustration>
  );
}
