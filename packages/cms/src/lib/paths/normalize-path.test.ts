import nodePath from "node:path";

import { describe, expect, test } from "vitest";

import { normalizePath } from "./normalize-path";

const paths = [
  "",
  ".",
  "..",
  "./",
  "../",
  "/",
  "//",
  "a",
  "a/",
  "a//b",
  "./a",
  "a/./b",
  "a/../b",
  "a/../..",
  "../a/../../b",
  "/a/../..",
  "/a/b/",
  "content/posts/a.md",
  "./content/",
  "content/",
  "/repo/apps/web/src/content",
  "a.md",
  ".env",
  "..md",
  "...",
  "a.",
  "a.b.",
  "....",
  "...md",
  ".a.",
  "a..",
  "a/.b",
  "dir.d/file",
  "dir/file.tar.gz",
  "C:\\site\\content",
];

// Stands in for path.posix where node:path doesn't exist, so it must agree.
describe("normalizePath", () => {
  test.each(paths)("matches path.posix.normalize for %j", (path) => {
    expect(normalizePath(path)).toBe(nodePath.posix.normalize(path));
  });
});
