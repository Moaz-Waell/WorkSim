import { afterEach, describe, expect, it, vi } from "vitest";

import {
  canPin,
  canReveal,
  canShowScene,
  readDevice,
} from "@/features/landing/motion/capabilities";

const DEVICE = { cores: 8, memory: 8, saveData: false, webgl: true };

it("reveals a headline only with motion, and only below the window", () => {
  expect(canReveal({ motion: true, top: 900, height: 720 })).toBe(true);
  expect(canReveal({ motion: false, top: 900, height: 720 })).toBe(false);
  // It has been painted already: hiding it now would make it disappear.
  expect(canReveal({ motion: true, top: 700, height: 720 })).toBe(false);
  expect(canReveal({ motion: true, top: -300, height: 720 })).toBe(false);
});

describe("the pinned story", () => {
  const room = { motion: true, width: 1280, height: 720, header: 53 };

  it("needs motion and 1024 px", () => {
    expect(canPin({ ...room, content: 500 })).toBe(true);
    expect(canPin({ ...room, content: 500, motion: false })).toBe(false);
    expect(canPin({ ...room, content: 500, width: 1024 })).toBe(true);
    expect(canPin({ ...room, content: 500, width: 1023 })).toBe(false);
  });

  it("needs a window that shows the tallest step below the header", () => {
    // 720 − 53 − 2 × 24 = 619
    expect(canPin({ ...room, content: 619 })).toBe(true);
    expect(canPin({ ...room, content: 620 })).toBe(false);
  });

  it("stays off while nothing has been measured", () => {
    expect(canPin({ ...room, content: 0 })).toBe(false);
  });
});

describe("the 3D scene", () => {
  const scene = { motion: true, width: 1280, ...DEVICE };

  it.each([
    ["everything there", {}, true],
    ["reduced motion", { motion: false }, false],
    ["a narrow window", { width: 1023 }, false],
    ["no WebGL", { webgl: false }, false],
    ["saveData", { saveData: true }, false],
    ["3 cores", { cores: 3 }, false],
    ["4 cores", { cores: 4 }, true],
    ["2 GB of memory", { memory: 2 }, false],
    ["4 GB of memory", { memory: 4 }, true],
    ["a browser that does not report memory", { memory: undefined }, true],
    ["a browser that does not report cores", { cores: undefined }, true],
  ])("%s", (_, change, expected) => {
    expect(canShowScene({ ...scene, ...change })).toBe(expected);
  });
});

describe("readDevice", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("takes what the browser reports", () => {
    vi.stubGlobal("WebGL2RenderingContext", class {});
    vi.stubGlobal("navigator", {
      hardwareConcurrency: 2,
      deviceMemory: 1,
      connection: { saveData: true },
    });
    expect(readDevice()).toEqual({
      cores: 2,
      memory: 1,
      saveData: true,
      webgl: true,
    });
  });

  it("manages without the parts that only Chromium has", () => {
    vi.stubGlobal("navigator", { hardwareConcurrency: 8 });
    expect(readDevice()).toMatchObject({ memory: undefined, saveData: false });
  });
});
