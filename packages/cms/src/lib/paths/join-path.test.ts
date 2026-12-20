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

  test.each([
    [["C:\\site\\content", "posts"], "C:/site/content/posts"],
    [["C:\\site\\content", "../posts"], "C:/site/posts"],
    [["content\\", "posts\\a.md"], "content/posts/a.md"],
    [["\\\\server\\share\\content", "posts"], "//server/share/content/posts"],
    [["//server/share/content", "../posts"], "//server/share/posts"],
    [["C:\\site\\..\\..\\content", "posts"], "C:/content/posts"],
    [["\\\\server\\share\\content", "../../../posts"], "//server/share/posts"],
  ])("reads \\ as / in %j", (segments, joined) => {
    expect(joinPath(...segments)).toBe(joined);
  });
});
