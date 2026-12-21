import { createHash } from "node:crypto";

import { expect, test } from "vitest";

import { getStaticResultPath } from "./get-static-result-path";

test("names a call's result by the SHA-1 of its function and data", async () => {
  const sha1 = createHash("sha1").update("fn__{-slug---guide-}").digest("hex");

  expect(
    await getStaticResultPath({ functionId: "fn", data: { slug: "guide" } }),
  ).toBe(`/__tsr/staticServerFnCache/${sha1}.json`);
});
