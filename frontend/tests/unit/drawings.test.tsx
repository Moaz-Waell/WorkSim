import { readdirSync } from "node:fs";

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Avatar } from "@/components/ui/avatar";
import { en } from "@/content/strings/en";
import { Stamp, type StampKind } from "@/design/drafting/stamp";
import { COLUMN_GLYPHS } from "@/design/glyphs/columns";
import { ROLE_GLYPHS } from "@/design/glyphs/roles";
import { TICKET_GLYPHS } from "@/design/glyphs/tickets";
import { BlankCatalog } from "@/design/illustrations/blank-catalog";
import { DeskAtNight } from "@/design/illustrations/desk-at-night";
import { DeskLampOff } from "@/design/illustrations/desk-lamp-off";
import { EmptyTable } from "@/design/illustrations/empty-table";
import { Envelope } from "@/design/illustrations/envelope";
import { JammedPlotter } from "@/design/illustrations/jammed-plotter";
import { LockedSheet } from "@/design/illustrations/locked-sheet";
import { MisplacedSheet } from "@/design/illustrations/misplaced-sheet";
import {
  ProductDrawing,
  type ProductKind,
} from "@/design/illustrations/product-drawing";
import { SprintMachine } from "@/design/illustrations/sprint-machine";
import { SquadTable } from "@/design/illustrations/squad-table";
import { ViewportSheet } from "@/design/illustrations/viewport-sheet";
import type { AgentRole } from "@/lib/api/contracts";

import { fromRoot } from "../support/files";

afterEach(cleanup);

const ILLUSTRATIONS = {
  BlankCatalog,
  ProductDrawing,
  DeskAtNight,
  DeskLampOff,
  Envelope,
  SquadTable,
  EmptyTable,
  MisplacedSheet,
  JammedPlotter,
  LockedSheet,
  ViewportSheet,
};

/** An attribute paints with the text colour, with nothing, or with a token. */
const PAINT = /^(?:none|currentColor|var\(--[\w-]+\)|url\(#.+\))$/;

function expectTokenPaint(container: HTMLElement) {
  for (const element of container.querySelectorAll("*")) {
    for (const name of ["fill", "stroke", "color", "stop-color"]) {
      const value = element.getAttribute(name);
      if (value !== null)
        expect(value, `${name} on ${element.tagName}`).toMatch(PAINT);
    }
  }
}

describe("glyphs", () => {
  const sheets = { ROLE_GLYPHS, TICKET_GLYPHS, COLUMN_GLYPHS };

  it.each([
    ["ROLE_GLYPHS", 7],
    ["TICKET_GLYPHS", 4],
    ["COLUMN_GLYPHS", 6],
  ] as const)(
    "%s has %i decorative drawings in the text colour",
    (name, count) => {
      const glyphs = Object.values(sheets[name]);
      expect(glyphs).toHaveLength(count);
      for (const Glyph of glyphs) {
        const { container } = render(<Glyph />);
        expect(
          container.querySelector("svg")?.getAttribute("aria-hidden"),
        ).toBe("true");
        expectTokenPaint(container);
        cleanup();
      }
    },
  );
});

describe.each(Object.entries(ILLUSTRATIONS))("%s", (_, Drawing) => {
  it("has 1.5 px strokes, the text colour and one accent", () => {
    const { container } = render(<Drawing />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("stroke-width")).toBe("1.5");
    expect(svg.getAttribute("stroke")).toBe("currentColor");
    expect(
      container.querySelectorAll("circle[fill='var(--signal)']"),
    ).toHaveLength(1);
    expectTokenPaint(container);
  });

  it("is decorative unless it gets a title", () => {
    const { container, getByRole } = render(
      <>
        <Drawing />
        <Drawing title="A drawing" />
      </>,
    );
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(getByRole("img", { name: "A drawing" })).toBeTruthy();
  });

  it("animates only when motion is safe, and not at all without `draw`", () => {
    const { container } = render(<Drawing />);
    const animated = [...container.querySelectorAll("[class*=animate-]")];
    expect(animated.length).toBeGreaterThan(3);
    for (const element of animated) {
      expect(element.getAttribute("class")).toMatch(
        /^motion-safe:group-data-draw\/drawing:animate-(?:draw|appear)$/,
      );
    }
    cleanup();
    const still = render(<Drawing draw={false} />).container;
    expect(still.querySelector("svg")?.hasAttribute("data-draw")).toBe(false);
  });
});

it("every illustration file is covered here", () => {
  const files = readdirSync(fromRoot("src/design/illustrations")).filter(
    // The frame, and the hero of the landing page, which has a test of its own.
    (file) => !["illustration.tsx", "sprint-machine.tsx"].includes(file),
  );
  expect(files).toHaveLength(Object.keys(ILLUSTRATIONS).length);
});

describe("SquadTable (IL-14)", () => {
  it("has a seat for each of the seven roles", () => {
    const { container } = render(<SquadTable />);
    const seats = [...container.querySelectorAll("[data-seat]")];
    expect(seats.map((seat) => seat.getAttribute("data-seat"))).toEqual(
      Object.keys(ROLE_GLYPHS),
    );
  });
});

describe("ProductDrawing (S-22)", () => {
  const partOf = (kind?: ProductKind) => {
    const { container } = render(<ProductDrawing kind={kind} />);
    const part = container.querySelector("[data-product]")!;
    const screen = container.querySelector("[data-screen]")!;
    const result = [part.innerHTML, screen.innerHTML];
    expect(
      container.querySelectorAll("circle[fill='var(--signal)']"),
    ).toHaveLength(1);
    expectTokenPaint(container);
    cleanup();
    return result;
  };
  const KINDS: ProductKind[] = [
    "parcel",
    "meal",
    "calendar",
    "receipt",
    "books",
    "ticket",
  ];

  it("is one drawing whose parts differ", () => {
    const drawn = KINDS.map(partOf);
    expect(new Set(drawn.map(([part]) => part)).size).toBe(KINDS.length);
    expect(new Set(drawn.map(([, screen]) => screen)).size).toBe(1);
  });

  it("has a neutral part when there is no kind", () => {
    const parts = KINDS.map((kind) => partOf(kind)[0]);
    expect(parts).not.toContain(partOf()[0]);
  });
});

describe("SprintMachine (the still of 3D-01)", () => {
  it("has a station for each column, the ticket, and one accent", () => {
    const { container, getByRole } = render(
      <SprintMachine ticketKey="SIM-14" />,
    );
    expect(getByRole("img").getAttribute("aria-label")).toBe(
      en["illustration.sprintMachine"],
    );
    const stations = [...container.querySelectorAll("[data-station]")];
    expect(
      new Set(stations.map((one) => one.getAttribute("data-station"))),
    ).toEqual(new Set(Object.keys(COLUMN_GLYPHS)));
    expect(container.textContent).toContain("SIM-14");
    expect(
      container.querySelectorAll("circle[fill='var(--signal)']"),
    ).toHaveLength(1);
    expectTokenPaint(container);
  });
});

describe("Stamp", () => {
  const kinds: StampKind[] = [
    "approved",
    "changes",
    "merged",
    "void",
    "recorded",
    "verified",
  ];

  it.each(kinds)("%s is a word, and lands only when it arrives", (kind) => {
    const { container } = render(<Stamp kind={kind} />);
    expect(container.textContent).toBe(en[`stamp.${kind}`]);
    expect(container.innerHTML).not.toContain("animate-");
    cleanup();
    const arriving = render(<Stamp kind={kind} arriving />).container;
    expect(arriving.innerHTML).toContain("motion-safe:animate-stamp");
  });
});

describe("Avatar of an agent", () => {
  it.each(Object.keys(ROLE_GLYPHS) as AgentRole[])("%s", (role) => {
    const { container, getByRole } = render(<Avatar agent={role} />);
    const tile = getByRole("img", { name: en[`role.${role}`] });
    expect(tile.className).toContain(`bg-role-${role.replace("_", "-")}-tint`);
    // Only the glyph: no initials and no presence dot.
    expect(tile.children).toHaveLength(1);
    expect(container.textContent).toBe("");
  });
});
