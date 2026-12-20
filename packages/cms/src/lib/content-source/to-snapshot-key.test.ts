import { expect, test } from "vitest";

import { toSnapshotKey } from "./to-snapshot-key";

test.each([
  ["content", "content/posts/a.md", "posts/a.md"],
  ["./content/", "content/posts/a.md", "posts/a.md"],
  ["content", "content", ""],
  ["/repo/content", "/repo/content/posts/a.md", "posts/a.md"],
  ["C:\\site\\content", "C:/site/content/posts/a.md", "posts/a.md"],
  [".", "posts/a.md", "posts/a.md"],
  ["", "posts/a.md", "posts/a.md"],
  [".", ".", ""],
  ["/", "/posts/a.md", "posts/a.md"],
])("%j holds %j as %j", (contentFolder, filePath, key) => {
  expect(toSnapshotKey(contentFolder, filePath)).toBe(key);
});

test.each([
  ["content", "contents/a.md"],
  ["content", "other/a.md"],
  ["content/posts", "content/a.md"],
  [".", "../a.md"],
  [".", "/a.md"],
])("%j doesn't hold %j", (contentFolder, filePath) => {
  expect(toSnapshotKey(contentFolder, filePath)).toBeUndefined();
});
