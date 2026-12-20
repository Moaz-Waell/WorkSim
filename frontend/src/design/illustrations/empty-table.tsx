import {
  Accent,
  Illustration,
  Line,
  type IllustrationProps,
} from "./illustration";

/** IL-01: an empty drafting table with a pinned blank card. */
export function EmptyTable(props: IllustrationProps) {
  return (
    <Illustration {...props}>
      <Line d="M40 96 64 22h112l24 74zM40 96v6h160v-6" />
      <Line d="M62 102 50 148M178 102l12 46M56 126h128" order={1} />
      <Line d="M46.5 76h147M47.8 72h144.4" order={2} />
      <Line d="M98 32h44v30H98z" order={3} />
      <Line d="M78 91h22l6-2.5-6-2.5H78z" order={4} />
      <Accent cx={120} cy={32} />
    </Illustration>
  );
}
