import {
  Accent,
  Illustration,
  Line,
  type IllustrationProps,
} from "./illustration";

/** IL-09: the moon over a drafting table. */
export function DeskAtNight(props: IllustrationProps) {
  return (
    <Illustration {...props}>
      <Line d="M52 112 70 72h100l18 40zM52 112v6h136v-6" />
      <Line d="M70 118 60 152M170 118l10 34M64 134h112" order={1} />
      <Line d="M98 80h44v24H98zM104 88h20M104 94h12" order={2} />
      <Line d="M186 14a21 21 0 1 0 18 31 17 17 0 0 1-18-31z" order={3} />
      <Line
        d="M36 30h10M41 25v10M84 16h8M88 12v8M136 38h6M139 35v6"
        order={4}
      />
      <Accent cx={150} cy={92} />
    </Illustration>
  );
}
