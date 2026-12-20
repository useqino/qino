import nodePath from "node:path";

import { describe, expect, test } from "vitest";

import { getBaseName } from "./get-base-name";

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

describe("getBaseName", () => {
  test.each(paths)("matches path.posix.basename for %j", (path) => {
    expect(getBaseName(path)).toBe(nodePath.posix.basename(path));
  });
});
