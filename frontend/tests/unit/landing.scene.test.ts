import { OrthographicCamera, SRGBColorSpace, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";

import {
  CURRENT,
  LIFT,
  project,
  SHEET,
  STATIONS,
  type Point,
} from "@/design/illustrations/sprint-machine";
import {
  placeInList,
  placeInPin,
} from "@/features/landing/motion/scroll-anchor";
import {
  CARD,
  cardAt,
  posterFrame,
  toScene,
} from "@/features/landing/scene/card-path";
import {
  createFrameMonitor,
  startDpr,
} from "@/features/landing/scene/frame-monitor";
import {
  HANDOVER_MARGIN,
  HEADROOM,
  heroPlace,
  sceneOwner,
  stage,
  stepAt,
  STORY_LENGTH,
  storyPlace,
} from "@/features/landing/scene/scene-progress";
import {
  readSceneColors,
  SCENE_TOKENS,
} from "@/features/landing/scene/token-colors";

describe("the place of the card", () => {
  it("rests at the station of each step, and is at the next when the step changes", () => {
    for (let step = 0; step < 6; step += 1) {
      expect(storyPlace(step)).toBeCloseTo(step, 5);
      expect(storyPlace(step + 0.5)).toBeCloseTo(step, 5);
    }
    expect(storyPlace(2.9999)).toBeCloseTo(3, 3);
    expect(storyPlace(STORY_LENGTH)).toBe(5);
  });

  it("never goes back while the story goes on", () => {
    let last = 0;
    for (let at = 0; at <= STORY_LENGTH; at += 0.01) {
      expect(storyPlace(at)).toBeGreaterThanOrEqual(last);
      last = storyPlace(at);
    }
  });

  it("starts in the hero where the poster has it, and ends at Done", () => {
    expect(heroPlace(0, 600)).toBe(CURRENT);
    expect(heroPlace(600, 600)).toBe(5);
    expect(heroPlace(100, 0)).toBe(CURRENT);
  });

  it("knows the step of a position", () => {
    expect([-1, 0, 0.99, 1, 5.5, 9].map(stepAt)).toEqual([0, 0, 0, 1, 5, 5]);
  });

  it("is exactly over the plinths", () => {
    STATIONS.forEach(({ x, y, h }, index) => {
      const card = cardAt(index);
      expect(card.x).toBeCloseTo(x, 5);
      expect(card.y).toBeCloseTo(h + LIFT, 5);
      expect(card.z).toBeCloseTo(y, 5);
    });
  });
});

it("the camera sees every point where the poster draws it", () => {
  const frame = posterFrame();
  const camera = new OrthographicCamera(
    frame.left,
    frame.right,
    frame.top,
    frame.bottom,
    frame.near,
    frame.far,
  );
  camera.position.set(30, 30, 30);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const points: Point[] = [
    [0, 0, 0],
    [12, 9, -0.4],
    [2, 7.1, 0.3],
    [11.2, 0.2, -3],
  ];
  for (const point of points) {
    const seen = new Vector3(...toScene(point)).project(camera);
    const drawn = project(point);
    // `project` rounds to a tenth of a pixel.
    expect(((seen.x + 1) / 2) * SHEET.width).toBeCloseTo(drawn.x, 0);
    const y = ((1 - seen.y) / 2) * (SHEET.height + HEADROOM) - HEADROOM;
    expect(y).toBeCloseTo(drawn.y, 0);
  }
});

it("keeps the whole card in the picture on its way", () => {
  const { left, right, top, bottom, near, far } = posterFrame();
  const camera = new OrthographicCamera(left, right, top, bottom, near, far);
  camera.position.set(30, 30, 30);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  for (let place = 0; place <= 5; place += 0.05) {
    for (const x of [-0.5, 0.5]) {
      for (const z of [-0.5, 0.5]) {
        const corner = cardAt(place);
        corner.x += x * CARD.width;
        corner.y += CARD.height;
        corner.z += z * CARD.depth;
        corner.project(camera);
        // Two pixels are left for the edge line.
        expect(Math.abs(corner.x), `x at ${place}`).toBeLessThan(0.99);
        expect(Math.abs(corner.y), `y at ${place}`).toBeLessThan(0.99);
      }
    }
  }
});

describe("who has the canvas", () => {
  const facts = { header: 53, pinned: true };

  it("the hero, while any part of its drawing or the margin is on the screen", () => {
    expect(sceneOwner({ ...facts, heroBottom: 400 })).toBe("hero");
    expect(sceneOwner({ ...facts, heroBottom: 54 - HANDOVER_MARGIN })).toBe(
      "hero",
    );
    expect(sceneOwner({ ...facts, heroBottom: 53 - HANDOVER_MARGIN })).toBe(
      "story",
    );
  });

  it("the hero, when the story is a list", () => {
    expect(sceneOwner({ ...facts, pinned: false, heroBottom: -2000 })).toBe(
      "hero",
    );
  });

  it("the stage forgets a slot that has left, and reports changes", () => {
    const heard = vi.fn();
    const stop = stage.subscribe(heard);
    const slot = document.createElement("div");
    const remove = stage.addSlot("hero", slot);
    expect(stage.slot("hero")).toBe(slot);
    remove();
    expect(stage.slot("hero")).toBeUndefined();
    stop();
    stage.setStory({ pinned: false, position: 0 });
    expect(heard).toHaveBeenCalledTimes(2);
  });
});

describe("the place of the reader", () => {
  const list = [0, 400, 800].map((top) => ({ top, bottom: top + 400 }));
  const from = (scrolled: number) =>
    placeInList(
      { top: -scrolled, bottom: 1200 - scrolled, heading: -100 - scrolled },
      list.map(({ top, bottom }) => ({
        top: top - scrolled,
        bottom: bottom - scrolled,
      })),
      { top: 1300 - scrolled, heading: 1380 - scrolled },
      53,
    );

  it("in the list", () => {
    expect(from(-200)).toEqual({ at: "before", top: 100 });
    expect(from(0)).toEqual({ at: "step", step: 0 });
    expect(from(500)).toEqual({ at: "step", step: 1 });
    expect(from(1200)).toEqual({ at: "after", top: 100 });
  });

  it("is the step whose heading is less than 200 px below the header", () => {
    // The heading of the second step, then of the third, 199 and 200 px below the header.
    expect(from(400 - 53 - 199)).toEqual({ at: "step", step: 1 });
    expect(from(400 - 53 - 200)).toEqual({ at: "step", step: 0 });
    expect(from(800 - 53 - 199)).toEqual({ at: "step", step: 2 });
    expect(from(800 - 53 - 200)).toEqual({ at: "step", step: 1 });
    // A heading right under the header wins over the next one.
    expect(from(400 - 53)).toEqual({ at: "step", step: 1 });
  });

  it("is not the first step before that has reached the header", () => {
    expect(from(-53 - 2)).toEqual({ at: "before", top: -45 });
    expect(from(-53 - 150)).toEqual({ at: "before", top: 103 });
    expect(from(-53)).toEqual({ at: "step", step: 0 });
  });

  it("is after the story when the next heading is less than 200 px below the header", () => {
    expect(from(1380 - 53 - 199)).toEqual({ at: "after", top: 172 });
    expect(from(1380 - 53 - 200)).toEqual({ at: "step", step: 2 });
  });

  it("in the pinned story", () => {
    expect(placeInPin(0, 9)).toEqual({ at: "before" });
    expect(placeInPin(3.4, 9)).toEqual({ at: "step", step: 3 });
    expect(placeInPin(STORY_LENGTH, 9)).toEqual({ at: "after", top: 9 });
  });
});

describe("the frame monitor", () => {
  const run = (milliseconds: number, frames: number, start = 1.75) => {
    const changes: number[] = [];
    const monitor = createFrameMonitor(start, (dpr) => changes.push(dpr));
    for (let index = 0; index <= frames; index += 1) {
      monitor.frame(index * milliseconds);
    }
    return { changes, monitor };
  };

  it("keeps the pixel ratio at 60 frames a second", () => {
    expect(run(16.7, 300).changes).toEqual([]);
  });

  it("lowers it step by step, and never below 1", () => {
    expect(run(33, 300).changes).toEqual([1.5, 1.25, 1]);
  });

  it("does not take a pause for a slow frame", () => {
    const { changes, monitor } = run(16.7, 10);
    for (let pause = 1; pause < 100; pause += 1) {
      monitor.rest();
      monitor.frame(pause * 5000);
    }
    expect(changes).toEqual([]);
  });

  it("starts between 1 and 1.75", () => {
    expect([0.8, 1, 1.5, 3].map(startDpr)).toEqual([1, 1, 1.5, 1.75]);
  });
});

it("a painted pixel becomes the same sRGB colour", () => {
  // #204E90, the comment of --primary in tokens.css
  const colors = readSceneColors(() => [0x20, 0x4e, 0x90, 255]);
  for (const token of SCENE_TOKENS) {
    expect(colors[token].getHexString(SRGBColorSpace)).toBe("204e90");
  }
});
