import { expect, test } from "../fixtures";
import { APP_URL } from "../servers";

// The address of these two pages carries a one-time token. The browser asks for the scripts and
// styles before it has read the page's <meta name="referrer">, so only the header covers them.
for (const path of ["/verify-email/confirm", "/reset-password"]) {
  test(`${path} sends Referrer-Policy: no-referrer`, async ({ request }) => {
    const response = await request.get(`${APP_URL}${path}?token=secret-token`);
    expect(response.status()).toBe(200);
    expect(response.headers()["referrer-policy"]).toBe("no-referrer");
  });
}

for (const path of ["/", "/verify-email", "/forgot-password"]) {
  test(`${path} does not get the rule of the token pages`, async ({
    request,
  }) => {
    const response = await request.get(`${APP_URL}${path}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["referrer-policy"]).not.toBe("no-referrer");
  });
}
