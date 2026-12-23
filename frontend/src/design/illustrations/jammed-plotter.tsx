import {
  Accent,
  Illustration,
  Line,
  type IllustrationProps,
} from "./illustration";

/** IL-06: a plotter with a jammed sheet. */
export function JammedPlotter(props: IllustrationProps) {
  return (
    <Illustration {...props}>
      <Line d="M72 60V14h96v46" />
      <Line d="M86 28h44M86 36h68M86 44h30" order={1} />
      <Line d="M26 60h188v24H26z" order={2} />
      <Line d="M42 84v62M198 84v62M30 146h24M186 146h24" order={3} />
      <Line d="M138 52h26v26h-26z" order={4} />
      <Line
        d="m72 84 5 11-9 8 11 6-6 11 15 3 9-9 12 11 13-9 12 10 10-12 12 5 5-12-8-7 9-7-6-9"
        order={5}
      />
      <Line d="m90 96 12 8 10-9 14 10 12-8 12 7" order={6} />
      <Accent cx={151} cy={65} />
    </Illustration>
  );
}
