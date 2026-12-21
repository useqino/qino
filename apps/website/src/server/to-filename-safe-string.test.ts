import { expect, test } from "vitest";

import { toFilenameSafeString } from "./to-filename-safe-string";

test("sorts object keys at every depth, leaving arrays in order", () => {
  expect(toFilenameSafeString({ b: [2, 1], a: { d: 1, c: 2 } })).toBe(
    toFilenameSafeString({ a: { c: 2, d: 1 }, b: [2, 1] }),
  );
});

test("replaces characters a file name can't hold, and whitespace", () => {
  expect(toFilenameSafeString({ slug: "guide/cli", q: "a b" })).toBe(
    "{-q---a_b-,-slug---guide-cli-}",
  );
});

test("reads no data as an empty string", () => {
  expect(toFilenameSafeString(undefined)).toBe("--");
});
