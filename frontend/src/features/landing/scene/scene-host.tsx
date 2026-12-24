"use client";

import { useEffect } from "react";

import { CURRENT, SHEET } from "@/design/illustrations/sprint-machine";
import { cssEase, duration, ease } from "@/design/motion";
import { headerHeight } from "@/features/landing/motion/scroll-anchor";
import { useSceneAllowed } from "@/features/landing/motion/use-landing-motion";

import {
  HEADROOM,
  heroPlace,
  sceneOwner,
  stage,
  storyPlace,
  type SlotName,
} from "./scene-progress";
import type { MountedScene } from "./sprint-machine-scene";

/** Half a window ahead, so that the scene is often there before its slot is. */
const NEAR = "50%";

const posterOf = () =>
  stage.slot("hero")?.querySelector<SVGSVGElement>(":scope > svg");

/**
 * Runs the scene until the returned function is called. There is one canvas, and so one
 * WebGL context, for both slots: the canvas element moves between them. Whatever fails, the
 * drawings are still in the slots and simply stay.
 */
function runScene(): () => void {
  const host = document.createElement("div");
  host.ariaHidden = "true";
  host.dataset.sceneHost = "";
  host.style.cssText =
    "position:absolute;pointer-events:none;transform-origin:0 0";
  const canvas = document.createElement("canvas");
  host.append(canvas);

  let scene: MountedScene | undefined;
  let owner: SlotName | undefined;
  let started = false;
  let ended = false;
  let gliding = 0;
  /** What the card shows. In the hero it first follows the poster, then the page. */
  let shown: number = CURRENT;
  let begun = false;

  const heroFacts = () => {
    const box = posterOf()?.getBoundingClientRect();
    const header = headerHeight();
    return { heroBottom: box?.bottom ?? 0, header };
  };

  const place = () => {
    if (owner === "story") return storyPlace(stage.story().position);
    const { heroBottom, header } = heroFacts();
    return heroPlace(window.scrollY, heroBottom + window.scrollY - header);
  };

  /** Lays the host over the drawing, and scales the picture like the poster scales. The hero centres its drawing in a wider slot. */
  const fit = () => {
    if (!owner) return;
    const slot = stage.slot(owner);
    if (!slot) return;
    const frame = slot.querySelector(":scope > svg") ?? slot;
    const [outer, inner] = [slot, frame].map((one) =>
      one.getBoundingClientRect(),
    ) as [DOMRect, DOMRect];
    host.style.left = `${inner.left - outer.left}px`;
    const scale = inner.width / SHEET.width;
    host.style.top = `${inner.top - outer.top - HEADROOM * scale}px`;
    host.style.scale = `${scale}`;
  };

  const leave = () => {
    host.getAnimations().forEach((animation) => animation.cancel());
    host.remove();
    for (const name of ["hero", "story"] as const) {
      delete stage.slot(name)?.dataset.scene;
    }
    owner = undefined;
  };

  /** From the place of the poster to the place that the page asks for. */
  const glide = () => {
    const from = shown;
    const start = performance.now();
    const step = (now: number) => {
      const share = Math.min((now - start) / duration.slow, 1);
      shown = from + (place() - from) * (1 - (1 - share) ** 3);
      scene?.move(shown);
      gliding = share < 1 ? requestAnimationFrame(step) : 0;
    };
    gliding = requestAnimationFrame(step);
  };

  const enter = (next: SlotName) => {
    const slot = stage.slot(next);
    if (!slot || !scene) return;
    cancelAnimationFrame(gliding);
    gliding = 0;
    leave();
    owner = next;
    const first = !begun;
    begun = true;
    if (!(first && next === "hero")) shown = place();
    fit();
    slot.append(host);
    // The frame is there before the browser paints the slot with the canvas in it.
    scene.show(shown);
    // Back in the hero it is still outside the window: the drawing must not show at all.
    const fade = first || next === "story";
    slot.dataset.scene = fade ? "fade" : "still";
    if (fade) {
      host.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: duration.moderate,
        easing: cssEase(ease.standard),
      });
    }
    if (first && next === "hero") glide();
  };

  const update = () => {
    if (!scene) return;
    const { pinned } = stage.story();
    const next = sceneOwner({ ...heroFacts(), pinned });
    if (next !== owner) enter(next);
    else if (!gliding) scene.move((shown = place()));
  };

  const end = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(gliding);
    near.disconnect();
    theme.disconnect();
    stopStage();
    window.removeEventListener("scroll", update);
    window.removeEventListener("resize", onResize);
    canvas.removeEventListener("webglcontextlost", end);
    leave();
    scene?.dispose();
    scene = undefined;
  };

  const begin = async () => {
    if (started) return;
    started = true;
    near.disconnect();
    const poster = posterOf();
    // The renderer takes over this context: asking for one to test would make two.
    const context = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    if (!poster || !context) return end();
    canvas.addEventListener("webglcontextlost", end);
    try {
      const { default: mountScene } = await import("./sprint-machine-scene");
      if (ended) return;
      const mounted = await mountScene({ canvas, context, poster });
      if (ended) return mounted.dispose();
      scene = mounted;
      update();
    } catch {
      end();
    }
  };

  const onResize = () => {
    fit();
    update();
  };

  const near = new IntersectionObserver(
    (entries) => {
      if (entries.some(({ isIntersecting }) => isIntersecting)) void begin();
    },
    { rootMargin: `${NEAR} 0px` },
  );
  const observe = () => {
    for (const name of ["hero", "story"] as const) {
      const slot = stage.slot(name);
      if (slot) near.observe(slot);
    }
  };
  observe();
  const stopStage = stage.subscribe(() => {
    if (scene) update();
    else if (!started) observe();
  });

  const theme = new MutationObserver(() => scene?.recolor());
  theme.observe(document.documentElement, { attributeFilter: ["class"] });
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", onResize);

  return end;
}

/** Shows the scene 3D-01 in the slots of the page, where the device and the settings allow it. */
export function SceneHost() {
  const allowed = useSceneAllowed();
  useEffect(() => (allowed ? runScene() : undefined), [allowed]);
  return null;
}
