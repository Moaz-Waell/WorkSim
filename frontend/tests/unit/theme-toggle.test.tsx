import { act, cleanup } from "@testing-library/react";
import { useLayoutEffect } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it } from "vitest";

import { ThemeToggleButton } from "@/components/patterns/theme-toggle-button";
import { themeStore } from "@/lib/theme/theme";

import { installMatchMedia } from "../support/media";

const container = document.createElement("div");
const button = () => container.querySelector("button")!;
const label = () => button().getAttribute("aria-label");
let root: Root | undefined;

beforeEach(() => {
  installMatchMedia();
  document.body.append(container);
});
afterEach(() => {
  act(() => root?.unmount());
  cleanup();
  container.remove();
  themeStore.set("system");
});

/**
 * Clicks when the button is hydrated but still holds the theme of the server: layout effects
 * run before React compares the store with it (FU-033).
 */
function ClickAtHydration({ onClick }: { onClick: (label: string) => void }) {
  useLayoutEffect(() => {
    onClick(label()!);
    button().click();
  }, [onClick]);
  return null;
}

it("a click right after hydration goes on from the stored theme", () => {
  const seen: string[] = [];
  const page = (
    <>
      <ThemeToggleButton icons={null} />
      <ClickAtHydration onClick={(name) => seen.push(name)} />
    </>
  );
  container.innerHTML = renderToString(page);
  themeStore.set("light");

  act(() => {
    root = hydrateRoot(container, page);
  });

  expect(seen).toEqual(["Theme: System"]);
  expect(themeStore.get()).toBe("dark");
  expect(label()).toBe("Theme: Dark");
});
