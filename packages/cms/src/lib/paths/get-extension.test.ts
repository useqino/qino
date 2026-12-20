import nodePath from "node:path";

import { describe, expect, test } from "vitest";

import { getExtension } from "./get-extension";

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

describe("getExtension", () => {
  test.each(paths)("matches path.posix.extname for %j", (path) => {
    expect(getExtension(path)).toBe(nodePath.posix.extname(path));
  });
});
