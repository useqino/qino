import { describe, expect, test } from "vitest";

import { ABSENT_FILE_VERSION } from "../../data/globals";
import type { ContentSource } from "../../types/content-source";
import { createSnapshotSource } from "./create-snapshot-source";

// Read through the type the runtime sees.
const source: ContentSource = createSnapshotSource(
  {
    qinoContentSnapshot: 1,
    contentFolder: "apps/web/content",
    folders: {
      "": [{ name: "docs", kind: "folder" }],
      docs: [
        { name: "intro.md", kind: "file" },
        { name: "guide", kind: "folder" },
        { name: ".draft.md", kind: "file" },
        { name: "notes.txt", kind: "file" },
      ],
    },
    files: { "docs/intro.md": { text: "# Intro\n", hash: "h1" } },
  },
  "content",
);

describe("createSnapshotSource", () => {
  test("lists a folder's files with the extension, as a glob does, and none for a folder it doesn't hold", async () => {
    expect(await source.listFiles("content/docs", ".md")).toEqual(["intro.md"]);
    expect(await source.listFiles("content/posts", ".md")).toEqual([]);
  });

  test("reads a folder's entries, and rejects a folder it doesn't hold as fs does", async () => {
    expect(await source.readFolder("content")).toEqual([
      { name: "docs", kind: "folder" },
    ]);
    await expect(source.readFolder("content/posts")).rejects.toMatchObject({
      code: "ENOENT",
      message: "ENOENT: no such file or directory, scandir 'content/posts'",
    });
  });

  test("reads a file, its version and whether it exists, and treats a file it doesn't hold as missing", async () => {
    expect(await source.readText("content/docs/intro.md")).toBe("# Intro\n");
    expect(await source.isFile("content/docs/intro.md")).toBe(true);
    expect(await source.observe("content/docs/intro.md")).toEqual({
      version: "h1",
      untrusted: false,
    });
    expect(source.readVersionSync("content/docs/intro.md")).toBe("h1");

    await expect(source.readText("content/docs/gone.md")).rejects.toMatchObject(
      { code: "ENOENT" },
    );
    expect(await source.isFile("content/docs")).toBe(false);
    expect(await source.observe("content/docs/gone.md")).toBeUndefined();
    expect(source.readVersionSync("content/docs/gone.md")).toBe(
      ABSENT_FILE_VERSION,
    );
  });

  test("holds nothing outside the content folder", async () => {
    expect(await source.isFile("docs/intro.md")).toBe(false);
    expect(source.readVersionSync("../content/docs/intro.md")).toBe(
      ABSENT_FILE_VERSION,
    );
  });

  test("resolves contentFolder to the one the snapshot recorded, and holds no images", async () => {
    expect(source.resolveContentFolder("content")).toBe("apps/web/content");
    expect(await source.observeMedia("public/cover.webp")).toBeUndefined();
    await expect(source.loadImageDecoder()).rejects.toThrow(
      "A content snapshot holds no images to decode.",
    );
  });
});
