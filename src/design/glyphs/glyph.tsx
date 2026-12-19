import type { ReactNode, SVGProps } from "react";

export interface GlyphProps extends Omit<
  SVGProps<SVGSVGElement>,
  "children" | "ref"
> {
  size?: number | string;
}

export type Glyph = (props: GlyphProps) => ReactNode;

/** Line symbols on a 24-unit grid in the text colour. Always next to a label, so hidden. */
export function glyph(shapes: ReactNode): Glyph {
  return function GlyphSvg({ size = "1em", ...props }) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        {...props}
      >
        {shapes}
      </svg>
    );
  };
}

export const dot = (cx: number, cy: number) => (
  <circle cx={cx} cy={cy} r={1} fill="currentColor" stroke="none" />
);
