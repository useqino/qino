import nodePath from "node:path";

import { describe, expect, test } from "vitest";

import { joinPath } from "./join-path";

describe("joinPath", () => {
  test.each([
    ["content", "posts"],
    ["./content", "posts", "a.md"],
    ["content/", "posts"],
    ["/repo/content", "../media", "/images/a.png"],
    ["public", "/images/a.png"],
    ["", ""],
    ["", "a"],
    ["a", "", "b"],
    ["a", ".."],
  ])("matches path.posix.join for %j", (...segments) => {
    expect(joinPath(...segments)).toBe(nodePath.posix.join(...segments));
  });
});
