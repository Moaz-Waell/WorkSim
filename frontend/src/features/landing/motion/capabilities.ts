/** When each part of the landing motion runs (P1.2, R1). The static page is the default. */

/** The breakpoint "lg": below it the page has one column. */
export const WIDE = 1024;
/** The space above and below the pinned content. */
export const PIN_MARGIN = 24;

interface RevealFacts {
  motion: boolean;
  /** Where the headline starts, measured from the top of the window. */
  top: number;
  height: number;
}

/** A headline that has been on the screen stays as it is: it must never disappear again. */
export const canReveal = ({ motion, top, height }: RevealFacts) =>
  motion && top >= height;

interface PinFacts {
  motion: boolean;
  width: number;
  height: number;
  header: number;
  /** The height of the tallest step. 0 while it is not known. */
  content: number;
}

export const canPin = ({ motion, width, height, header, content }: PinFacts) =>
  motion &&
  width >= WIDE &&
  content > 0 &&
  height - header - 2 * PIN_MARGIN >= content;

export interface Device {
  cores?: number;
  /** In GB. Only Chromium reports it. */
  memory?: number;
  saveData: boolean;
  webgl: boolean;
}

export const canShowScene = ({
  motion,
  width,
  cores = 4,
  memory = 4,
  saveData,
  webgl,
}: Device & { motion: boolean; width: number }) =>
  motion && width >= WIDE && webgl && !saveData && cores >= 4 && memory >= 4;

/** `webgl` only says that the browser knows WebGL. The scene still has to get a context. */
export function readDevice(): Device {
  const { hardwareConcurrency, deviceMemory, connection } =
    navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
  return {
    cores: hardwareConcurrency,
    memory: deviceMemory,
    saveData: connection?.saveData === true,
    webgl: "WebGL2RenderingContext" in globalThis,
  };
}
