import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AccountThemeSync } from "@/components/patterns/account-theme-sync";
import { createMockApi } from "@/lib/api/adapters/mock/create-api";
import { SimEngine } from "@/lib/api/adapters/mock/engine/sim-engine";
import { ApiError, type UiTheme } from "@/lib/api/contracts";
import type { Api } from "@/lib/api/ports";
import { QueryProvider } from "@/lib/api/query/query-provider";
import { useCatalog } from "@/lib/api/query/use-catalog";
import { useShownError } from "@/lib/api/query/use-shown-error";
import { switchTheme, themePending, themeStore } from "@/lib/theme/theme";

import { installMatchMedia } from "../support/media";

let api: Api;

beforeEach(() => {
  installMatchMedia();
  localStorage.clear();
  themeStore.set("system");
  api = createMockApi(new SimEngine());
});
afterEach(cleanup);

const accountTheme = async () => (await api.auth.me()).uiTheme;
const choose = (theme: UiTheme) =>
  act(() => switchTheme(theme, { x: 0, y: 0 }));
const mount = () =>
  render(
    <QueryProvider api={api}>
      <AccountThemeSync />
    </QueryProvider>,
  );
/** The profile has arrived and the sync listens. */
const settled = async (calls: ReturnType<typeof vi.spyOn>) => {
  await waitFor(() => expect(calls).toHaveBeenCalled());
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
};

describe("AccountThemeSync (FU-010)", () => {
  it("takes the theme of the account on a new device, without writing back", async () => {
    await api.auth.updateProfile({ uiTheme: "dark" });
    const update = vi.spyOn(api.auth, "updateProfile");
    const me = vi.spyOn(api.auth, "me");
    mount();
    await waitFor(() => expect(themeStore.get()).toBe("dark"));
    await settled(me);
    expect(update).not.toHaveBeenCalled();
  });

  it("saves a choice to the account and keeps the local copy", async () => {
    const me = vi.spyOn(api.auth, "me");
    mount();
    await settled(me);
    choose("dark");
    expect(themePending.get()).toBe(true);
    await waitFor(async () => expect(await accountTheme()).toBe("dark"));
    await waitFor(() => expect(themePending.get()).toBe(false));
    expect(localStorage.getItem("worksim.theme")).toBe("dark");
  });

  it("ends on the last of several quick choices", async () => {
    const me = vi.spyOn(api.auth, "me");
    mount();
    await settled(me);
    for (const theme of ["light", "dark", "light"] as const) choose(theme);
    await waitFor(() => expect(themePending.get()).toBe(false));
    expect(await accountTheme()).toBe("light");
    expect(themeStore.get()).toBe("light");
  });

  it("a choice made signed out wins over the older one of the account", async () => {
    await api.auth.updateProfile({ uiTheme: "light" });
    choose("dark");
    mount();
    await waitFor(async () => expect(await accountTheme()).toBe("dark"));
    expect(themeStore.get()).toBe("dark");
  });

  it("keeps the choice for later when the save fails", async () => {
    const update = vi
      .spyOn(api.auth, "updateProfile")
      .mockRejectedValueOnce(new ApiError("NetworkError"));
    const me = vi.spyOn(api.auth, "me");
    const { unmount } = mount();
    await settled(me);
    choose("dark");
    await settled(update);
    expect(themePending.get()).toBe(true);
    expect(themeStore.get()).toBe("dark");
    unmount();
    mount();
    await waitFor(async () => expect(await accountTheme()).toBe("dark"));
  });
});

function Probe() {
  const catalog = useCatalog();
  const error = useShownError(catalog);
  if (error) {
    return (
      <button type="button" onClick={() => void catalog.refetch()}>
        {error.code}
      </button>
    );
  }
  return <p>{catalog.data?.[0]?.title ?? "…"}</p>;
}

describe("useCatalog and useShownError", () => {
  it("keeps the error in place until the retry has an answer", async () => {
    let answer = () => {};
    vi.spyOn(api.enrollment, "catalog")
      .mockRejectedValueOnce(new ApiError("InternalError"))
      .mockReturnValueOnce(
        new Promise((resolve) => {
          answer = () => resolve(createCatalog());
        }),
      );
    render(
      <QueryProvider api={api}>
        <Probe />
      </QueryProvider>,
    );
    const button = await screen.findByRole("button", { name: "InternalError" });
    button.focus();
    fireEvent.click(button);
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.getByRole("button")).toBe(button);
    expect(document.activeElement).toBe(button);
    act(() => answer());
    expect(await screen.findByText("Courier Dispatch")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

const createCatalog = () => [
  {
    id: "1",
    title: "Courier Dispatch",
    domain: "Logistics",
    description: "",
    difficulty: "beginner" as const,
    sprintCount: 1,
    competencies: [],
    tracks: [],
    versionNumber: 1,
  },
];
