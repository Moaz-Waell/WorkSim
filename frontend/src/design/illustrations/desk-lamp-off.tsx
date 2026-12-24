import {
  Accent,
  Illustration,
  Line,
  type IllustrationProps,
} from "./illustration";

/** IL-08: a desk lamp that is switched off. */
export function DeskLampOff(props: IllustrationProps) {
  return (
    <Illustration {...props}>
      <Line d="M32 132h176M44 132v14M196 132v14" />
      <Line d="M66 132v-6h44v6M88 126 66 78l50-36" order={1} />
      <Line d="M62 78a4 4 0 1 0 8 0 4 4 0 1 0-8 0" order={2} />
      <Line d="m108 34 16 20M124 54l34 6-30-40-20 14" order={2} />
      <Line d="M136 57a10 10 0 0 0 16-20" order={3} />
      <Line d="M134 132v-4h48v4M140 128v-4h36v4" order={4} />
      <Accent cx={102} cy={129} r={3} />
    </Illustration>
  );
}
