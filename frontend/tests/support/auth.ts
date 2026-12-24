import type { Page } from "@playwright/test";

import type {} from "../../src/lib/api/adapters/mock/dev-hook";
import { expect } from "../fixtures";

/** Every seeded user has it (`fixtures/seed.ts`). It opens nothing outside the mock. */
export const DEMO_PASSWORD = "Demo-Pass1";
export const NEW_PASSWORD = "Fresh-Start2";
export const NOUR = "nour.adel@example.com";
export const NEWCOMER = {
  fullName: "Omar Khaled",
  email: "omar.khaled@example.com",
};

/** Puts the mock into a scenario, then opens a page. The dev-tools build only. */
export async function openIn(
  page: Page,
  seedId: string,
  path: string,
  { signOut = false } = {},
): Promise<void> {
  // Open to everyone, and it asks the API for something, which loads the mock.
  await page.goto("/forbidden");
  await page.getByRole("link", { name: /^Go to / }).waitFor();
  await page.evaluate(
    async ([id, out]) => {
      await window.__WORKSIM_MOCK__!.reset(id);
      if (out) await window.__WORKSIM_MOCK__!.signOut();
    },
    [seedId, signOut] as const,
  );
  await page.goto(path);
}

/**
 * The submit button is disabled in the HTML of the server, and works once React runs.
 * `toBeEnabled` would also wait for `aria-disabled`, which means "not complete yet" here.
 */
export const hydrated = (page: Page) =>
  expect(page.locator("button[type=submit]")).toHaveJSProperty(
    "disabled",
    false,
    { timeout: 15_000 },
  );

export const emailField = (page: Page) =>
  page.getByRole("textbox", { name: "Email" });
export const passwordField = (page: Page, name = "Password") =>
  page.getByLabel(name, { exact: true });
export const submit = (page: Page) => page.locator("button[type=submit]");

export async function signIn(
  page: Page,
  password = DEMO_PASSWORD,
  email = NOUR,
): Promise<void> {
  await hydrated(page);
  await emailField(page).fill(email);
  await passwordField(page).fill(password);
  await submit(page).click();
}

/** Fills the registration and sends it. */
export async function register(page: Page, email = NEWCOMER.email) {
  await hydrated(page);
  await page.getByLabel("Full name").fill(NEWCOMER.fullName);
  await emailField(page).fill(email);
  await passwordField(page).fill(NEW_PASSWORD);
  await passwordField(page, "Confirm password").fill(NEW_PASSWORD);
  await page.getByRole("checkbox").click();
  await submit(page).click();
}

/** The link of the newest email of a kind. It is gone after a full page load. */
export async function mailedLink(
  page: Page,
  kind: "email_verification" | "password_reset",
): Promise<string> {
  const newest = () =>
    page.evaluate(
      (wanted) =>
        window.__WORKSIM_MOCK__
          ?.outbox()
          .filter((mail) => mail.kind === wanted)
          .at(-1)?.link ?? null,
      kind,
    );
  await expect.poll(newest).not.toBeNull();
  return (await newest())!;
}

/** Everything that the browser keeps for this site, as one text. */
export const storageOf = (page: Page): Promise<string> =>
  page.evaluate(async () => {
    const parts = [
      JSON.stringify({ ...localStorage }),
      JSON.stringify({ ...sessionStorage }),
    ];
    const answer = <T>(request: IDBRequest<T>) =>
      new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    for (const { name } of await indexedDB.databases()) {
      const db = await answer(indexedDB.open(name!));
      for (const store of db.objectStoreNames) {
        const rows = await answer(
          db.transaction(store).objectStore(store).getAll(),
        );
        parts.push(JSON.stringify(rows));
      }
      db.close();
    }
    return parts.join("\n");
  });

/**
 * Holds back every script, so the page stays as the server sent it, until `release`.
 * `urls` collects each address that the browser asks for or shows.
 */
export async function holdScripts(page: Page) {
  const urls: string[] = [];
  page.on("request", (request) => urls.push(request.url()));
  page.on("framenavigated", (frame) => urls.push(frame.url()));
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/_next\/.*\.js/, async (route) => {
    await released;
    await route.continue();
  });
  return { urls, release };
}
