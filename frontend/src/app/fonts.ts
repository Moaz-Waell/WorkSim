import {
  Archivo,
  Atkinson_Hyperlegible_Mono,
  Atkinson_Hyperlegible_Next,
} from "next/font/google";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-archivo",
});

// next/font has no metrics for these two; typography.css defines their fallback faces.
const atkinsonNext = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-atkinson-next",
  adjustFontFallback: false,
  fallback: ["Atkinson Next Fallback", "Arial", "sans-serif"],
});

const atkinsonMono = Atkinson_Hyperlegible_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-atkinson-mono",
  adjustFontFallback: false,
  fallback: ["Atkinson Mono Fallback", "Courier New", "monospace"],
  // Used for small identifiers only, so it does not compete with the two text faces.
  preload: false,
});

/** Classes for <html> that define the font variables used in typography.css. */
export const fontVariables = [archivo, atkinsonNext, atkinsonMono]
  .map((font) => font.variable)
  .join(" ");
