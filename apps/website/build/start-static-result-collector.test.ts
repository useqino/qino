import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vitest";

import { startStaticResultCollector } from "./start-static-result-collector";

const path = `/__tsr/staticServerFnCache/${"a".repeat(40)}.json`;

test("writes a result under the client folder", async () => {
  const clientDir = await mkdtemp(join(tmpdir(), "collector-"));
  const collector = await startStaticResultCollector(clientDir);
  const response = await fetch(collector + path, { method: "PUT", body: "{}" });

  expect(response.status).toBe(204);
  expect(await readFile(join(clientDir, path), "utf8")).toBe("{}");
});

test.each([
  ["another path", "PUT", "/../../etc/passwd"],
  ["another method", "POST", path],
])("refuses %s", async (_, method, target) => {
  const collector = await startStaticResultCollector(
    await mkdtemp(join(tmpdir(), "collector-")),
  );
  const response = await fetch(collector + target, { method, body: "{}" });

  expect(response.status).toBe(400);
});
