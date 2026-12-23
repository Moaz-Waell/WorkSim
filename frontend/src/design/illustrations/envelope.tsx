import {
  Accent,
  Illustration,
  Line,
  type IllustrationProps,
} from "./illustration";

/** An opened envelope with a letter on its way out, for "Check your inbox". */
export function Envelope(props: IllustrationProps) {
  return (
    <Illustration {...props}>
      <Line d="M56 66v70h128V66" />
      <Line d="M56 66l64 44 64-44M56 136l48-37M184 136l-48-37" order={1} />
      <Line d="M56 66l20-14M184 66l-20-14" order={2} />
      <Line d="M76 79V26h88v53" order={2} />
      <Line d="M90 42h36M90 54h60M90 66h48" order={3} />
      <Line d="M38 146h164M38 142v8M202 142v8" order={4} />
      <Accent cx={150} cy={42} />
    </Illustration>
  );
}
