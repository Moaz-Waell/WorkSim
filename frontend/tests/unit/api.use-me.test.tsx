import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createMockApi } from "@/lib/api/adapters/mock/create-api";
import { SimEngine } from "@/lib/api/adapters/mock/engine/sim-engine";
import { QueryProvider } from "@/lib/api/query/query-provider";
import { useCatalog } from "@/lib/api/query/use-catalog";
import { useMe } from "@/lib/api/query/use-me";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Both queries have an answer that is younger than 30 seconds. */
async function mount(seedId: string) {
  const api = createMockApi(new SimEngine({ seedId }));
  const me = vi.spyOn(api.auth, "me");
  const catalog = vi.spyOn(api.enrollment, "catalog");
  const { result } = renderHook(
    () => ({ me: useMe(), catalog: useCatalog() }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryProvider api={api}>{children}</QueryProvider>
      ),
    },
  );
  await waitFor(() => {
    expect(result.current.me.data).toBeDefined();
    expect(result.current.catalog.data).toBeDefined();
  });
  return { api, me, catalog, result };
}

/** The tab is hidden or shown, and every request that follows is answered. */
const turn = (state: DocumentVisibilityState) =>
  act(async () => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

describe("useMe when the tab becomes visible (FU-046)", () => {
  it("asks again while the email is not verified, and no other query does", async () => {
    const { api, me, catalog, result } = await mount("auth.unverified");
    expect(result.current.me.data!.emailVerified).toBe(false);
    const profile = await api.auth.me();
    me.mockClear();

    await turn("hidden");
    expect(me).not.toHaveBeenCalled();
    await turn("visible");
    expect(me).toHaveBeenCalledOnce();

    me.mockResolvedValue({ ...profile, emailVerified: true });
    await turn("hidden");
    await turn("visible");
    expect(me).toHaveBeenCalledTimes(2);
    expect(result.current.me.data!.emailVerified).toBe(true);

    // Verified now, so the answer counts for 30 seconds like any other.
    await turn("hidden");
    await turn("visible");
    expect(me).toHaveBeenCalledTimes(2);
    expect(catalog).toHaveBeenCalledOnce();
  });

  it("does not ask again for a verified user", async () => {
    const { me } = await mount("default");
    await turn("hidden");
    await turn("visible");
    expect(me).toHaveBeenCalledOnce();
  });
});
