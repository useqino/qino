import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

import { expect, test } from "vitest";

import { getStaticResultPath } from "./get-static-result-path";

test("names a call's result by the SHA-1 of its function and data", async () => {
  const sha1 = createHash("sha1").update("fn__{-slug---guide-}").digest("hex");

  expect(
    await getStaticResultPath({ functionId: "fn", data: { slug: "guide" } }),
  ).toBe(`/__tsr/staticServerFnCache/${sha1}.json`);
});

test("follows the version of TanStack's middleware it copies", async () => {
  const manifest = createRequire(import.meta.url).resolve(
    "@tanstack/start-static-server-functions/package.json",
  );
  const { version } = JSON.parse(await readFile(manifest, "utf8"));

  // A new version may name its files otherwise: compare its
  // `getStaticCacheUrl` with `getStaticResultPath`, then update both.
  expect(version).toBe("1.167.45");
});
