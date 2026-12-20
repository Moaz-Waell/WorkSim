import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- only to empty its queue between tests
import { toast as sonner } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  BANNER_PRIORITY,
  BannerStack,
  type ActiveBanners,
} from "@/components/patterns/banner";
import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { EmptyState } from "@/components/patterns/empty-state";
import { ErrorState } from "@/components/patterns/error-state";
import { Skeleton, type SkeletonVariant } from "@/components/patterns/skeleton";
import { TitleBlock } from "@/components/patterns/title-block";
import { toast, Toaster } from "@/components/patterns/toast";
import { toastPosition } from "@/components/patterns/toast-view";
import { TypedConfirm } from "@/components/patterns/typed-confirm";
import { Button } from "@/components/ui/button";
import {
  RECENT_MESSAGES_LIMIT,
  useRecentMessages,
} from "@/lib/messages/recent-messages";

import { installMatchMedia } from "../support/media";

const route = vi.hoisted(() => ({ pathname: "/dashboard" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));

beforeEach(() => {
  installMatchMedia();
  route.pathname = "/dashboard";
  useRecentMessages.getState().clear();
});
afterEach(() => {
  // sonner replays what is still open to the next Toaster.
  sonner.dismiss();
  cleanup();
  vi.useRealTimers();
});

const recent = () =>
  useRecentMessages.getState().messages.map(({ kind, text }) => [kind, text]);

describe("Toast", () => {
  const start = () => {
    vi.useFakeTimers();
    render(
      <>
        <Toaster />
      </>,
    );
  };
  /** Also lets the toast code arrive, which loads with the first toast. */
  const tick = (ms: number) =>
    act(async () => {
      await vi.dynamicImportSettled();
      await vi.advanceTimersByTimeAsync(ms);
    });
  /** sonner marks the toast in the next frame, then removes it after its exit. */
  const dismiss = async () => {
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    await tick(50);
    await tick(500);
  };
  const shown = (text: string) => screen.queryByText(text) !== null;

  it.each([
    ["success", "status"],
    ["info", "status"],
    ["warning", "status"],
    ["error", "alert"],
  ] as const)("%s has the role %s", async (kind, role) => {
    start();
    toast[kind]("Saved.");
    // One step for the region, which loads with the first toast, and one for the toast.
    await tick(20);
    await tick(20);
    expect(screen.getByRole(role).textContent).toContain("Saved.");
    // The region around it must not announce it a second time.
    expect(
      screen.getByRole(role).closest("section")?.getAttribute("aria-live"),
    ).toBe("off");
    await dismiss();
    expect(screen.queryByRole(role)).toBeNull();
  });

  it("success leaves after 5 s; an error stays until it is dismissed", async () => {
    start();
    toast.success("PR submitted.");
    toast.error("The save failed. Try again.");
    await tick(4900);
    expect(shown("PR submitted.")).toBe(true);
    await tick(700);
    expect(shown("PR submitted.")).toBe(false);
    await tick(10 * 60_000);
    expect(shown("The save failed. Try again.")).toBe(true);
    await dismiss();
    expect(shown("The save failed. Try again.")).toBe(false);
  });

  it("shows three at most, the newest ones", async () => {
    start();
    for (const n of [1, 2, 3, 4, 5]) toast.error(`Error ${n}`);
    await tick(50);
    const visible = [
      ...document.querySelectorAll("[data-sonner-toast][data-visible=true]"),
    ].map((item) => item.querySelector("[role=alert]")?.textContent);
    expect(visible).toEqual([
      "Error: Error 5",
      "Error: Error 4",
      "Error: Error 3",
    ]);
  });

  it.each([
    ["/w/enr-1", "bottom-left"],
    ["/w/enr-1/tickets/SIM-14", "bottom-left"],
    ["/w", "bottom-left"],
    ["/", "bottom-right"],
    ["/dashboard", "bottom-right"],
    ["/welcome", "bottom-right"],
  ])("on %s it sits %s", async (pathname, position) => {
    expect(toastPosition(pathname)).toBe(position);
    route.pathname = pathname;
    start();
    toast.error("Error");
    await tick(20);
    const list = document.querySelector<HTMLElement>("[data-sonner-toaster]");
    expect(`${list?.dataset.yPosition}-${list?.dataset.xPosition}`).toBe(
      position,
    );
    await dismiss();
  });

  it("keeps every toast in Recent messages, newest first", () => {
    toast.success("One");
    toast.info("Two");
    toast.warning("Three");
    toast.error("Four");
    expect(recent()).toEqual([
      ["error", "Four"],
      ["warning", "Three"],
      ["info", "Two"],
      ["success", "One"],
    ]);
  });

  it("drops the oldest messages above the limit", () => {
    const { add } = useRecentMessages.getState();
    for (let n = 0; n <= RECENT_MESSAGES_LIMIT; n += 1) add("info", `${n}`);
    expect(recent()).toHaveLength(RECENT_MESSAGES_LIMIT);
    expect(recent()[0]).toEqual(["info", `${RECENT_MESSAGES_LIMIT}`]);
    expect(recent()).not.toContainEqual(["info", "0"]);
  });
});

describe("BannerStack", () => {
  const all: ActiveBanners = {
    // Given in reverse, so that the order cannot come from the caller.
    unverifiedEmail: { message: "Unverified email" },
    mainAdvanced: { message: "Main advanced" },
    offShift: { message: "Off Shift" },
    paused: { message: "Paused" },
    reconnecting: { message: "Reconnecting" },
  };
  const PLANNED = [
    "Reconnecting",
    "Paused",
    "Off Shift",
    "Main advanced",
    "Unverified email",
  ];
  const order = () =>
    [...document.querySelectorAll("p")].map((line) => line.textContent);

  it("puts the highest priority first", () => {
    render(<BannerStack active={all} />);
    expect(BANNER_PRIORITY).toHaveLength(PLANNED.length);
    expect(order()).toEqual(PLANNED);
  });

  it("keeps the order when some do not apply", () => {
    const { unverifiedEmail, offShift } = all;
    render(<BannerStack active={{ unverifiedEmail, offShift }} />);
    expect(order()).toEqual(["Off Shift", "Unverified email"]);
  });

  it("runs the action", () => {
    const onClick = vi.fn();
    render(
      <BannerStack
        active={{
          paused: {
            message: "Paused",
            action: { label: "Resume now", onClick },
          },
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Resume now" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("Skeleton", () => {
  const variants: SkeletonVariant[] = [
    "text",
    "card",
    "table-row",
    "board-column",
    "editor",
  ];

  it.each(variants)("%s shows nothing for 300 ms", (variant) => {
    vi.useFakeTimers();
    const { container } = render(<Skeleton variant={variant} />);
    act(() => vi.advanceTimersByTime(299));
    expect(container.innerHTML).toBe("");
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("status").textContent).toBe("Loading…");
    const line = container.querySelector("[data-scan-line]")!;
    // Hidden by default, shown and moving only when motion is safe.
    expect(line.className.split(" ")).toEqual(
      expect.arrayContaining(["hidden", "motion-safe:block"]),
    );
  });

  it("never appears when the content is there in time", () => {
    vi.useFakeTimers();
    const { container, unmount } = render(<Skeleton variant="text" />);
    act(() => vi.advanceTimersByTime(200));
    unmount();
    act(() => vi.advanceTimersByTime(1000));
    expect(container.innerHTML).toBe("");
  });
});

describe("EmptyState and ErrorState", () => {
  it("the page variant uses the message as its heading", () => {
    render(<EmptyState variant="page" message="We couldn't find that page." />);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "We couldn't find that page.",
      }),
    ).toBeTruthy();
  });

  it.each(["inline", "page"] as const)(
    "%s error: cause, remedy and Try again",
    (variant) => {
      const onRetry = vi.fn();
      render(
        <ErrorState
          variant={variant}
          cause="The board did not load."
          remedy="Check your connection."
          onRetry={onRetry}
        />,
      );
      const alert = within(screen.getByRole("alert"));
      expect(alert.getByText("The board did not load.")).toBeTruthy();
      expect(alert.getByText("Check your connection.")).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
      expect(onRetry).toHaveBeenCalledOnce();
    },
  );

  it.each([
    [500, true],
    [503, true],
    [404, false],
    [429, false],
    [undefined, false],
  ])("with status %s the reference shows: %s", (status, visible) => {
    render(
      <ErrorState
        cause="It failed."
        remedy="Try again."
        onRetry={() => {}}
        status={status}
        reference="abc123"
      />,
    );
    expect(screen.queryByText("Reference: abc123") !== null).toBe(visible);
  });
});

describe("TitleBlock", () => {
  it("pairs each label with its value", () => {
    render(
      <TitleBlock
        title={<h2>Submit SIM-14</h2>}
        fields={[
          { label: "Ticket", value: "SIM-14" },
          { label: "Rev", value: "2" },
        ]}
      />,
    );
    expect(screen.getByRole("heading", { name: "Submit SIM-14" })).toBeTruthy();
    const terms = screen.getAllByRole("term").map((term) => term.textContent);
    const values = screen.getAllByRole("definition").map((d) => d.textContent);
    expect(terms).toEqual(["Ticket", "Rev"]);
    expect(values).toEqual(["SIM-14", "2"]);
  });
});

describe("confirmation dialogs", () => {
  function Harness({
    typed = false,
    onConfirm = () => {},
    danger,
  }: {
    typed?: boolean;
    onConfirm?: () => void;
    danger?: boolean;
  }) {
    const [open, setOpen] = useState(false);
    const shared = {
      open,
      onOpenChange: setOpen,
      trigger: <Button>Open</Button>,
      title: "Delete account",
      consequence: "Your records are erased.",
      confirmLabel: "Delete account",
      onConfirm,
    };
    return (
      <>
        {typed ? (
          <TypedConfirm {...shared} />
        ) : (
          <ConfirmDialog {...shared} danger={danger} />
        )}
      </>
    );
  }
  const open = () => {
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    return within(screen.getByRole("alertdialog", { name: "Delete account" }));
  };

  it("shows the consequence in bold and confirms", () => {
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} danger />);
    const dialog = open();
    expect(dialog.getByText("Your records are erased.").className).toContain(
      "type-body-strong",
    );
    const confirm = dialog.getByRole("button", { name: "Delete account" });
    expect(confirm.className).toContain("bg-danger");
    expect(document.activeElement).toBe(
      dialog.getByRole("button", { name: "Cancel" }),
    );
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("typed: focus starts on Cancel although there is a text field", () => {
    render(<Harness typed />);
    const dialog = open();
    expect(document.activeElement).toBe(
      dialog.getByRole("button", { name: "Cancel" }),
    );
  });

  it("typed: blocked until the text is exactly DELETE", () => {
    const onConfirm = vi.fn();
    render(<Harness typed onConfirm={onConfirm} />);
    const dialog = open();
    const input = dialog.getByLabelText("Type DELETE to confirm");
    const confirm = dialog.getByRole("button", { name: "Delete account" });
    const type = (value: string) =>
      fireEvent.change(input, { target: { value } });

    for (const text of [
      "",
      "delete",
      "Delete",
      "DELET",
      "DELETE ",
      " DELETE",
      "DELETED",
    ]) {
      type(text);
      expect(confirm.getAttribute("aria-disabled"), text).toBe("true");
      expect(confirm).toHaveProperty("disabled", false);
      fireEvent.click(confirm);
      fireEvent.submit(input.closest("form")!);
    }
    expect(onConfirm).not.toHaveBeenCalled();

    type("DELETE");
    expect(confirm.hasAttribute("aria-disabled")).toBe(false);
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("typed: closing the dialog forgets the word", () => {
    render(<Harness typed />);
    let dialog = open();
    fireEvent.change(dialog.getByLabelText("Type DELETE to confirm"), {
      target: { value: "DELETE" },
    });
    fireEvent.click(dialog.getByRole("button", { name: "Cancel" }));
    dialog = open();
    expect(
      dialog
        .getByRole("button", { name: "Delete account" })
        .getAttribute("aria-disabled"),
    ).toBe("true");
  });
});
