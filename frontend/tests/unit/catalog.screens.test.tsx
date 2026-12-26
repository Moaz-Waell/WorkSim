import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EnrollSection } from "@/features/enrollment/enroll-section";
import { createMockApi } from "@/lib/api/adapters/mock/create-api";
import { SimEngine } from "@/lib/api/adapters/mock/engine/sim-engine";
import {
  ApiError,
  type CatalogEntry,
  type EnrollmentView,
  type SimulationId,
} from "@/lib/api/contracts";
import type { Api } from "@/lib/api/ports";
import { QueryProvider } from "@/lib/api/query/query-provider";
import { useCatalog } from "@/lib/api/query/use-catalog";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

let api: Api;
let engine: SimEngine;

/** The section as the detail page shows it: with the unfiltered catalog. */
function Page({ title }: { title: string }) {
  const { data } = useCatalog();
  const entry = data?.find((row) => row.title === title);
  return entry ? <EnrollSection entry={entry} catalog={data!} /> : null;
}

async function open(seedId: string, title = "Campus Library") {
  engine = new SimEngine({ seedId });
  api = createMockApi(engine);
  render(
    <QueryProvider api={api}>
      <Page title={title} />
    </QueryProvider>,
  );
  await screen.findByRole("heading", { name: "Tracks" });
}

const button = (track = "Backend") =>
  screen.getByRole("button", { name: `Enroll in ${track} track` });
const dialog = () => screen.findByRole("alertdialog");
const confirm = async () =>
  within(await dialog()).getByRole("button", { name: /^Enroll in/ });

async function openDialog() {
  fireEvent.click(button());
  return dialog();
}

/** The call runs until the test ends it. */
function holdTheCall() {
  let finish!: (result: EnrollmentView | ApiError) => void;
  const call = vi.spyOn(api.enrollment, "enroll").mockImplementation(
    () =>
      new Promise((resolve, reject) => {
        finish = (result) =>
          result instanceof ApiError ? reject(result) : resolve(result);
      }),
  );
  return {
    call,
    finish: (r: EnrollmentView | ApiError) => act(async () => finish(r)),
  };
}

const CREATED = { id: "enr-new" } as EnrollmentView;

beforeEach(() => {
  push.mockReset();
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the enroll buttons (R7)", () => {
  it("are free for a verified learner with one other simulation", async () => {
    await open("default");
    for (const track of ["Frontend", "Backend"]) {
      expect(button(track).getAttribute("aria-disabled")).toBeNull();
    }
  });

  it.each([
    ["catalog.unverified", "Verify your email to enroll"],
    ["catalog.limit", "You can have at most 2 active simulations"],
  ])(
    "%s: blocked, focusable, with the reason as text",
    async (seed, reason) => {
      await open(seed);
      await waitFor(() =>
        expect(button().getAttribute("aria-disabled")).toBe("true"),
      );
      expect(button().hasAttribute("disabled")).toBe(false);
      expect(screen.getAllByText(reason).length).toBeGreaterThan(0);
      expect(document.body.textContent).not.toMatch(/FR-\d/);
      fireEvent.click(button());
      expect(screen.queryByRole("alertdialog")).toBeNull();
    },
  );

  it.each([
    ["default", "Courier Dispatch", "Backend", /^\/w\/[\w-]+$/],
    [
      "catalog.limit",
      "Clinic Appointments",
      "Frontend",
      /^\/enrollments\/[\w-]+\/onboarding$/,
    ],
    // An open enrollment comes before the other reasons.
    ["catalog.unverified", "Courier Dispatch", "Backend", /^\/w\/[\w-]+$/],
  ] as const)("%s, %s: already enrolled", async (seed, title, track, path) => {
    await open(seed, title);
    expect(
      screen.getByText(`You're already enrolled (${track} track)`),
    ).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Open" }).getAttribute("href"),
    ).toMatch(path);
    expect(screen.queryByRole("button", { name: /^Enroll/ })).toBeNull();
  });
});

describe("the enrollment dialog (R8)", () => {
  it("says exactly what the learner agrees to", async () => {
    await open("default");
    const box = await openDialog();
    expect(
      within(box).getByRole("heading", {
        name: "Enroll in the Backend track?",
      }),
    ).toBeDefined();
    const facts = [...box.querySelectorAll("dl > div")].map((row) => [
      row.querySelector("dt")!.textContent,
      row.querySelector("dd")!.textContent,
    ]);
    expect(facts).toEqual([
      ["Track", "Backend"],
      ["Languages", "Python, FastAPI"],
      ["Test tools", "pytest, httpx, SQLite in-memory, ruff"],
    ]);
    expect(
      within(box).getByText("Content version v1 (fixed for this enrollment)"),
    ).toBeDefined();
    expect(
      within(box)
        .getAllByRole("listitem")
        .map(({ textContent }) => textContent),
    ).toEqual([
      "One active enrollment per simulation",
      "At most two active enrollments",
    ]);
    expect(
      within(box).getByText("The track can't be changed later").className,
    ).toContain("strong");
    expect(within(box).getByRole("button", { name: "Cancel" })).toBeDefined();
  });

  it("enrolls once on a double click, and opens the onboarding", async () => {
    await open("default");
    await openDialog();
    const { call, finish } = holdTheCall();
    const submit = await confirm();
    // Both in one tick, before React can draw the button as busy.
    act(() => {
      submit.click();
      submit.click();
    });
    await waitFor(() => expect(call).toHaveBeenCalled());
    fireEvent.click(submit);
    expect(call).toHaveBeenCalledOnce();
    expect(push).not.toHaveBeenCalled();
    await finish(CREATED);
    await waitFor(() =>
      expect(push).toHaveBeenCalledExactlyOnceWith(
        "/enrollments/enr-new/onboarding",
      ),
    );
    fireEvent.click(submit);
    expect(call).toHaveBeenCalledOnce();
  });

  it("cannot be closed while the call runs", async () => {
    await open("default");
    const box = await openDialog();
    const { finish } = holdTheCall();
    fireEvent.click(await confirm());
    await screen.findByText("Creating your repository…");
    fireEvent.keyDown(box, { key: "Escape" });
    fireEvent.click(within(box).getByRole("button", { name: "Cancel" }));
    fireEvent.click(within(box).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("alertdialog")).not.toBeNull();
    await finish(new ApiError("InternalError", { reference: "abc" }));
    fireEvent.keyDown(box, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("shows the steps only while the call runs, and reads out one message", async () => {
    await open("default");
    const box = await openDialog();
    const { finish } = holdTheCall();
    const spoken: string[] = [];
    const region = box.querySelector("[role=status]")!;
    expect(region.textContent).toBe("");
    new MutationObserver(() => spoken.push(region.textContent!)).observe(
      region,
      { childList: true, characterData: true, subtree: true },
    );
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fireEvent.click(await confirm());
    const steps = [
      "Creating your repository…",
      "Seeding Sprint 1 backlog…",
      "Assembling your squad…",
    ];
    for (const step of steps) {
      const line = await screen.findByText(step);
      expect(line.closest("[aria-hidden=true]")).not.toBeNull();
      expect(line.closest("[role=status]")).toBeNull();
      await act(() => vi.advanceTimersByTimeAsync(1_000));
    }
    // The last one stays for as long as the call needs.
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(screen.getByText(steps[2]!)).toBeDefined();
    await finish(CREATED);
    for (const step of steps) expect(screen.queryByText(step)).toBeNull();
    expect(spoken.filter(Boolean)).toEqual([
      "Creating your enrollment. This can take a moment.",
    ]);
  });

  it.each([
    [
      "one_per_simulation",
      /already have an active enrollment in this simulation/,
    ],
    ["max_two_active", /already have 2 active simulations/],
    [
      "a rule from later",
      /at most 2 active simulations, and one per simulation/,
    ],
  ])(
    "EnrollmentLimit %s stays inside and asks for the catalog again",
    async (rule, text) => {
      await open("default");
      const box = await openDialog();
      const catalog = vi.spyOn(api.enrollment, "catalog");
      const { finish } = holdTheCall();
      fireEvent.click(await confirm());
      await waitFor(() => expect(api.enrollment.enroll).toHaveBeenCalled());
      await finish(new ApiError("EnrollmentLimit", { rule }));
      expect((await within(box).findByRole("alert")).textContent).toMatch(text);
      await waitFor(() => expect(catalog).toHaveBeenCalledWith({}));
      expect(push).not.toHaveBeenCalled();
    },
  );

  it("the focus stays near when the fresh catalog comes after Cancel (A5)", async () => {
    await open("default");
    const box = await openDialog();
    const { finish } = holdTheCall();
    fireEvent.click(await confirm());
    await waitFor(() => expect(api.enrollment.enroll).toHaveBeenCalled());

    const fresh = (await api.enrollment.catalog({})).map(
      (entry): CatalogEntry =>
        entry.title === "Campus Library"
          ? {
              ...entry,
              enrollment: { id: "e", track: "backend", status: "onboarding" },
            }
          : entry,
    );
    let answer!: (entries: CatalogEntry[]) => void;
    vi.spyOn(api.enrollment, "catalog").mockImplementation(
      () => new Promise((resolve) => (answer = resolve)),
    );
    await finish(
      new ApiError("EnrollmentLimit", { rule: "one_per_simulation" }),
    );
    fireEvent.click(within(box).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(document.activeElement).toBe(button()));

    // This takes the button away.
    await act(async () => answer(fresh));
    await screen.findByText("You're already enrolled (Backend track)");
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Tracks" }),
    );
  });

  it("EmailNotVerified comes with a Resend link that works (UC-10 A2)", async () => {
    await open("default");
    const box = await openDialog();
    const send = vi.spyOn(api.auth, "resendVerification").mockResolvedValue();
    const { finish } = holdTheCall();
    fireEvent.click(await confirm());
    await waitFor(() => expect(api.enrollment.enroll).toHaveBeenCalled());
    await finish(new ApiError("EmailNotVerified"));
    expect((await within(box).findByRole("alert")).textContent).toMatch(
      /email is not verified yet/,
    );
    const resend = within(box).getByRole("button", { name: "Resend link" });
    fireEvent.click(resend);
    await waitFor(() => expect(send).toHaveBeenCalledOnce());
    await within(box).findByRole("button", { name: /^Resend link in/ });
    // It can be sent again, for example after the link was opened in another tab.
    expect((await confirm()).getAttribute("aria-disabled")).toBeNull();
  });

  it.each([
    ["NotFound", undefined, /We couldn't find that/],
    ["RateLimited", undefined, /Too many requests/],
    ["NetworkError", undefined, /did not answer/],
    ["InternalError", "abc123", /Reference: abc123/],
  ] as const)("%s shows inside", async (code, reference, text) => {
    await open("default");
    const box = await openDialog();
    const { finish } = holdTheCall();
    fireEvent.click(await confirm());
    await waitFor(() => expect(api.enrollment.enroll).toHaveBeenCalled());
    await finish(new ApiError(code, { reference }));
    expect((await within(box).findByRole("alert")).textContent).toMatch(text);
    // A new try starts without the old message.
    fireEvent.click(await confirm());
    await waitFor(() => expect(within(box).queryByRole("alert")).toBeNull());
  });

  it("asks for the chosen simulation and track", async () => {
    await open("default");
    const enroll = vi.spyOn(api.enrollment, "enroll");
    fireEvent.click(button("Frontend"));
    fireEvent.click(await confirm());
    await waitFor(() => expect(push).toHaveBeenCalled());
    const id: SimulationId = (await api.enrollment.catalog({})).find(
      ({ title }) => title === "Campus Library",
    )!.id;
    expect(enroll).toHaveBeenCalledExactlyOnceWith({
      simulationId: id,
      track: "frontend",
    });
  });
});
