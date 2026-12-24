import { CanvasTexture } from "three";

/** Pixels per unit of the table: about twice what a dense screen shows. */
const SHARP = 96;

type Draw = (pen: CanvasRenderingContext2D) => void;

/**
 * Flat artwork as a texture, drawn in units of the table. Only its shape counts: the
 * material gives it the colour of the ink, so a new theme needs no new texture.
 */
export function artwork(width: number, depth: number, draw: Draw) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width * SHARP);
  canvas.height = Math.ceil(depth * SHARP);
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("No 2D canvas for the labels of the scene.");
  pen.scale(SHARP, SHARP);
  pen.lineCap = pen.lineJoin = "round";
  draw(pen);
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

/** A canvas cannot set text smaller than a pixel well, so the text is set large and scaled. */
export function write(
  pen: CanvasRenderingContext2D,
  text: string,
  {
    x,
    y,
    size,
    family,
  }: { x: number; y: number; size: number; family: string },
) {
  pen.save();
  pen.translate(x, y);
  pen.scale(size / 100, size / 100);
  pen.font = `100px ${family}`;
  pen.fillText(text, 0, 0);
  pen.restore();
}

/** Copies a glyph of the poster: 24 units wide there, `size` units of the table here. */
export function traceGlyph(
  pen: CanvasRenderingContext2D,
  glyph: SVGSVGElement,
  size: number,
) {
  pen.save();
  pen.scale(size / 24, size / 24);
  pen.lineWidth = Number(glyph.getAttribute("stroke-width"));
  for (const shape of glyph.children) {
    const number = (name: string) => Number(shape.getAttribute(name));
    if (shape.tagName === "path") {
      pen.stroke(new Path2D(shape.getAttribute("d")!));
    } else if (shape.tagName === "circle") {
      pen.beginPath();
      pen.arc(number("cx"), number("cy"), number("r"), 0, 2 * Math.PI);
      pen.stroke();
    }
  }
  pen.restore();
}
