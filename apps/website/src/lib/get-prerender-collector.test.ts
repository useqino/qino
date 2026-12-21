import { expect, test } from "vitest";

import { getPrerenderCollector } from "./get-prerender-collector";
import { prerenderHeader } from "./prerender-header";

function collectorFor(url: string, collector?: string) {
  const headers = collector ? { [prerenderHeader]: collector } : undefined;
  return getPrerenderCollector(new Request(url, { headers }))?.href ?? null;
}

test("returns the collector of a request the build prerenders", () => {
  expect(
    collectorFor("http://localhost:4173/docs", "http://127.0.0.1:4000"),
  ).toBe("http://127.0.0.1:4000/");
});

test.each([
  ["no header", "http://localhost/docs", undefined],
  [
    "a request from outside",
    "https://www.qino.works/docs",
    "http://127.0.0.1:4000",
  ],
  [
    "a collector off the machine",
    "http://localhost/docs",
    "https://example.com",
  ],
  ["a value that isn't a URL", "http://localhost/docs", "1"],
])("returns null for %s", (_, url, collector) => {
  expect(collectorFor(url, collector)).toBeNull();
});
