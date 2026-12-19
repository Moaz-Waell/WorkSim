import { expect, test } from "../fixtures";

test("the production build has no design-system route (FE-R7)", async ({
  request,
}) => {
  const response = await request.get("/dev/design-system");
  expect(response.status()).toBe(404);
});
