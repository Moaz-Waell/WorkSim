import type { Page } from "@playwright/test";

import { DEV_TOOLS_URL } from "../servers";

/**
 * Opens the design-system page and waits until it can be used. The skeletons come from an
 * effect, so once they show, React has hydrated the page and run its effects. Input before
 * that is lost, and Radix still has its server-only markup in place.
 */
export async function openGallery(page: Page): Promise<void> {
  await page.goto(`${DEV_TOOLS_URL}/dev/design-system`);
  await page.locator("[data-skeleton]").last().waitFor();
}
