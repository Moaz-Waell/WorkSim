import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import GlobalError from "@/app/global-error";
import { ErrorBoundaryView } from "@/features/shell/error-boundary";
import { ApiError } from "@/lib/api/contracts";

import { installMatchMedia } from "../support/media";

vi.mock("@/app/fonts", () => ({ fontVariables: "font-variables" }));

// The sheet loads on demand; the first load is slower than `findBy` waits.
beforeAll(() => import("@/features/shell/error-sheet"));

let logged: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  installMatchMedia();
  logged = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  logged.mockRestore();
});

describe("S-71", () => {
  it.each([
    [
      "the digest of a server error",
      Object.assign(new Error(), { digest: "123@E1" }),
      "123@E1",
    ],
    [
      "the correlation id of the API",
      new ApiError("InternalError", { reference: "mock-abc" }),
      "mock-abc",
    ],
  ])("shows %s, and does not log it again", async (_, error, reference) => {
    render(<ErrorBoundaryView error={error} retry={() => {}} />);
    expect(await screen.findByText(`Reference: ${reference}`)).toBeTruthy();
    expect(logged).not.toHaveBeenCalled();
  });

  it.each([new Error("Broken"), "only a text", null])(
    "gives %s an id of its own and logs both together",
    async (error) => {
      render(<ErrorBoundaryView error={error} retry={() => {}} />);
      const line = await screen.findByText(/^Reference: [0-9a-f]{8}$/);
      const id = line.textContent!.replace("Reference: ", "");
      expect(logged).toHaveBeenCalledWith(`Reference: ${id}`, error);
    },
  );

  it("Try again calls retry", async () => {
    const retry = vi.fn();
    render(<ErrorBoundaryView error={new Error()} retry={retry} />);
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});

describe("global-error, which replaces the root layout", () => {
  it("is a whole document with the language, the theme script and the fonts", () => {
    const html = renderToStaticMarkup(
      <GlobalError error={new Error()} retry={() => {}} />,
    );
    expect(html).toMatch(/^<html lang="en" class="font-variables">/);
    expect(html).toContain("worksim.theme");
    expect(html).toContain("<title>Something went wrong · WorkSim</title>");
    expect(html).toContain('<main id="main"');
  });
});
