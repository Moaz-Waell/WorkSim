import { Color, SRGBColorSpace } from "three";

export const SCENE_TOKENS = [
  "ink",
  "surface",
  "surface-raised",
  "surface-sunken",
  "canvas",
  "signal",
] as const;

export type SceneToken = (typeof SCENE_TOKENS)[number];
export type SceneColors = Record<SceneToken, Color>;

type Bytes = ArrayLike<number>;

/** three.js cannot read `oklch()`. The browser paints one pixel of it. */
function paintPixel(): (color: string) => Bytes {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext("2d", {
    colorSpace: "srgb",
    willReadFrequently: true,
  });
  if (!pen) throw new Error("No 2D canvas for the colours of the scene.");
  return (color) => {
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = color;
    pen.fillRect(0, 0, 1, 1);
    return pen.getImageData(0, 0, 1, 1).data;
  };
}

export const fromBytes = ([red = 0, green = 0, blue = 0]: number[]) =>
  new Color().setRGB(red / 255, green / 255, blue / 255, SRGBColorSpace);

/** The colours of the theme that <html> has now. */
export function readSceneColors(paint = paintPixel()): SceneColors {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(
    SCENE_TOKENS.map((token) => [
      token,
      fromBytes(Array.from(paint(style.getPropertyValue(`--${token}`)))),
    ]),
  ) as SceneColors;
}
