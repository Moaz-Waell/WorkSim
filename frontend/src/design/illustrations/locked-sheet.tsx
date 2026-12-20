import {
  Accent,
  Illustration,
  Line,
  type IllustrationProps,
} from "./illustration";

/** IL-11: a folded sheet with a lock. */
export function LockedSheet(props: IllustrationProps) {
  return (
    <Illustration {...props}>
      <Line d="M62 12h88l28 28v108H62z" />
      <Line d="M150 12v28h28" order={1} />
      <Line d="M62 124h116" order={2} />
      <Line d="M76 30h44M76 40h28" order={3} />
      <Line d="M98 74h44v34H98z" order={4} />
      <Line d="M106 74V64a14 14 0 0 1 28 0v10" order={5} />
      <Line d="M120 94v6M76 136h30M150 136h14" order={6} />
      <Accent cx={120} cy={90} />
    </Illustration>
  );
}
