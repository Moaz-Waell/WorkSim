import {
  Accent,
  Illustration,
  Line,
  type IllustrationProps,
} from "./illustration";

/** IL-04: a magnifier over a blank catalog sheet. */
export function BlankCatalog(props: IllustrationProps) {
  return (
    <Illustration {...props}>
      <Line d="M44 20h128v120H44zM44 36h128M52 28h34" />
      <Line d="M54 46h48v36H54zM114 46h48v36h-48z" order={1} />
      <Line d="M54 92h48v36H54zM114 92h20M114 92v36h30" order={2} />
      <Line d="M186 98a26 26 0 1 1-52 0 26 26 0 0 1 52 0z" order={3} />
      <Line d="M179 116l25 25M174.5 120.5l25 25 4.5-4.5" order={4} />
      <Accent cx={160} cy={98} />
    </Illustration>
  );
}
