/** OKLCH → sRGB conversion and WCAG 2.1 contrast, independent of any browser. */

export type Rgb = readonly [number, number, number];

const OKLCH = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/;

function encode(channel: number): number {
  const value = Math.min(1, Math.max(0, channel));
  return value <= 0.0031308
    ? 12.92 * value
    : 1.055 * value ** (1 / 2.4) - 0.055;
}

function decode(channel: number): number {
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

/** Converts an opaque `oklch(L C H)` colour to 8-bit sRGB, clipped to the gamut. */
export function oklchToRgb(value: string): Rgb {
  const match = OKLCH.exec(value);
  if (!match) throw new Error(`Not an opaque oklch() colour: ${value}`);
  const [lightness, chroma, hue] = match.slice(1).map(Number) as [
    number,
    number,
    number,
  ];
  const angle = (hue * Math.PI) / 180;
  const a = chroma * Math.cos(angle);
  const b = chroma * Math.sin(angle);

  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;

  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return linear.map((c) => Math.round(encode(c) * 255)) as unknown as Rgb;
}

/**
 * `color-mix(in oklab, first share, second)` for two opaque oklch() colours. Returns an
 * oklch() string.
 */
export function mixOklab(first: string, share: number, second: string): string {
  const read = (value: string) => {
    const match = OKLCH.exec(value);
    if (!match) throw new Error(`Not an opaque oklch() colour: ${value}`);
    const [l, c, h] = match.slice(1).map(Number) as [number, number, number];
    const angle = (h * Math.PI) / 180;
    return [l, c * Math.cos(angle), c * Math.sin(angle)] as const;
  };
  const from = read(first);
  const to = read(second);
  const mix = (index: 0 | 1 | 2) =>
    from[index] * share + to[index] * (1 - share);
  const [a, b] = [mix(1), mix(2)];
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  const parts = [mix(0), Math.hypot(a, b), hue];
  return `oklch(${parts.map((part) => part.toFixed(6)).join(" ")})`;
}

export function rgbToHex(rgb: Rgb): string {
  return `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((c) => decode(c / 255)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(first: Rgb, second: Rgb): number {
  const [light, dark] = [luminance(first), luminance(second)].sort(
    (x, y) => y - x,
  ) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}
