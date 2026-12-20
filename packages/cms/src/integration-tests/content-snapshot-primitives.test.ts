import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";

import { initQino } from "../runtime/qino/init-qino";
import type {
  ContentSnapshot,
  ContentSnapshotLoader,
} from "../types/content-snapshot";
import { createCliProject } from "./create-cli-project";
import { runQinoBuild } from "./run-qino-build";

type ParseAuthor = () => undefined;
type SnapshotModule = { default: ContentSnapshot };

let tmp: string;

beforeEach(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), "qino-snapshot-primitives-"));
  await createCliProject(tmp, {
    "qino/index.ts": `
      import { initQino } from "@qino/cms";
      export default initQino({
        contentFolder: "content",
        mediaFolder: "public",
        siteUrl: "https://example.com",
        contentSnapshot: () => import("./_generated/content-snapshot.js"),
        cli: { build: { contentSnapshot: true } },
      });
    `,
    "qino/primitives.ts": `
      import { z } from "zod";
      import qino from "./index";
      export const authors = qino.defineCollection({
        directory: "authors", extension: ".json", schema: z.object({ name: z.string() }),
      });
      export const docs = qino.defineTree({
        directory: "docs", extension: ".md", titleField: "title",
        schema: z.object({ title: z.string(), author: z.string() }),
        relations: { author: authors },
        markdown: { stats: true, toc: true },
        pages: { index: "/docs", entry: "/docs/{slug}", title: "Docs" },
      });
      export const posts = qino.defineCollection({
        directory: "posts", extension: ".md",
        schema: z.object({ title: z.string(), author: z.string() }),
        relations: { author: authors },
      });
      export const about = qino.defineItem({
        file: "about.md",
        schema: z.object({ title: z.string(), start: z.string() }),
        relations: { start: docs },
        page: "/about",
      });
    `,
    "content/authors/jane.json": '{ "name": "Jane" }\n',
    "content/docs/_order.json": '["intro.md", "guide.md"]\n',
    "content/docs/intro.md":
      "---\ntitle: Intro\nauthor: authors/jane.json\n---\n\n# Intro\n\nSee [the guide](/docs/guide).\n",
    "content/docs/guide.md":
      "---\ntitle: Guide\nauthor: authors/jane.json\n---\n\n## Setup\n\nInstall it.\n\n## Use\n\nRun it.\n",
    "content/docs/guide/_order.json": '["config.md", "cli.md"]\n',
    "content/docs/guide/cli.md":
      "---\ntitle: CLI\nauthor: content/authors/jane.json\n---\n\nRun `qino build`.\n",
    "content/docs/guide/config.md":
      "---\ntitle: Config\nauthor: authors/jane.json\n---\n",
    "content/docs/.drafts/wip.md": "---\ntitle: WIP\n---\n",
    "content/docs/notes.txt": "Not a page.\n",
    "content/posts/one.md": "---\ntitle: One\nauthor: authors/jane.json\n---\n",
    "content/posts/two.md": "---\ntitle: Two\nauthor: authors/jane.json\n---\n",
    "content/posts/three.md":
      "---\ntitle: Three\nauthor: authors/jane.json\n---\n",
    "content/about.md":
      "---\ntitle: About\nstart: docs/guide/cli.md\n---\n\nWho we are.\n",
  });
});

afterEach(async () => {
  await fs.rm(tmp, { recursive: true, force: true });
});

/** The project's definitions, read in this process as a deployed site would. */
function setup(
  contentSnapshot?: ContentSnapshotLoader,
  parseAuthor?: ParseAuthor,
) {
  const qino = initQino({
    contentFolder: path.join(tmp, "content"),
    mediaFolder: path.join(tmp, "public"),
    siteUrl: "https://example.com",
    incrementalEntries: true,
    contentSnapshot,
  });
  const authors = qino.defineCollection({
    directory: "authors",
    extension: ".json",
    schema: z.object({ name: z.string() }),
  });
  const docs = qino.defineTree({
    directory: "docs",
    extension: ".md",
    titleField: "title",
    schema: z.object({ title: z.string(), author: z.string() }),
    relations: { author: authors },
    markdown: { stats: true, toc: true },
    pages: { index: "/docs", entry: "/docs/{slug}", title: "Docs" },
  });
  const about = qino.defineItem({
    file: "about.md",
    schema: z.object({ title: z.string(), start: z.string() }),
    relations: { start: docs },
    page: "/about",
  });
  const posts = qino.defineCollection({
    directory: "posts",
    extension: ".md",
    schema: z.object({ title: z.string(), author: z.string() }),
    relations: { author: { target: authors, parse: parseAuthor } },
  });
  return { docs, about, posts };
}

function importSnapshot(file = "content-snapshot.js") {
  return import(
    path.join(tmp, "qino/_generated", file)
  ) as Promise<SnapshotModule>;
}

async function readTree({ docs }: ReturnType<typeof setup>) {
  return docs.getFlatTree().catch((error: Error) => error.message);
}

/** The snapshot as `qino build` would write it with `key` deleted from disk. */
function withoutPath(snapshot: ContentSnapshot, key: string) {
  const inside = (path: string) => path == key || path.startsWith(`${key}/`);
  const parent = key.includes("/") ? key.slice(0, key.lastIndexOf("/")) : "";
  const name = key.slice(parent.length ? parent.length + 1 : 0);
  return {
    ...snapshot,
    files: Object.fromEntries(
      Object.entries(snapshot.files).filter(([path]) => !inside(path)),
    ),
    folders: Object.fromEntries(
      Object.entries(snapshot.folders)
        .filter(([path]) => !inside(path))
        .map(([path, entries]) => [
          path,
          path == parent
            ? entries.filter((entry) => entry.name != name)
            : entries,
        ]),
    ),
  };
}

async function readAll({ docs, about, posts }: ReturnType<typeof setup>) {
  const fail = (error: Error) => error.message;
  return {
    tree: await docs.getTree(),
    flat: await docs.getFlatTree(),
    entries: await docs.getEntries(),
    entry: await docs.getEntry("guide/cli"),
    ancestors: await docs.getAncestorNodes("guide/cli"),
    next: await docs.getNextNode("guide"),
    previous: await docs.getPreviousNode("guide/cli"),
    docsMarkdown: await docs.getPageMarkdown("guide"),
    item: await about.getEntry(),
    itemMarkdown: await about.getPageMarkdown(),
    posts: await posts.getEntries(),
    missing: await docs.getEntry("nope").catch(fail),
  };
}

test("trees, items and relations read the same from the snapshot as from files, with the content folder gone", async () => {
  await runQinoBuild(tmp);
  const fromFiles = await readAll(setup());

  await fs.rm(path.join(tmp, "content"), { recursive: true });
  const fromSnapshot = await readAll(setup(importSnapshot));

  expect(fromSnapshot).toEqual(fromFiles);
  expect(fromFiles.flat.map(({ slug }) => slug)).toEqual([
    "intro",
    "guide",
    "guide/config",
    "guide/cli",
  ]);
  expect(fromFiles.item.start.title).toBe("CLI");
  expect(fromFiles.entry._toc).toEqual([]);
  expect(fromFiles.entries[1]?._toc.map(({ text }) => text)).toEqual([
    "Setup",
    "Use",
  ]);
}, 60_000);

test("an item file missing from the snapshot fails as a file missing from disk", async () => {
  await runQinoBuild(tmp);
  const { default: snapshot } = await importSnapshot();
  const { "about.md": _, ...files } = snapshot.files;

  await fs.rm(path.join(tmp, "content/about.md"));
  const fromFiles = await setup()
    .about.getEntry()
    .catch((e: Error) => e);
  await fs.rm(path.join(tmp, "content"), { recursive: true });
  const fromSnapshot = await setup(async () => ({
    default: { ...snapshot, files },
  }))
    .about.getEntry()
    .catch((e: Error) => e);

  expect(fromSnapshot).toBeInstanceOf(Error);
  expect((fromSnapshot as Error).message).toBe((fromFiles as Error).message);
}, 60_000);

test.each([
  ["an order file", "docs/_order.json"],
  ["a folder's sibling file", "docs/guide.md"],
  ["a tree's folder", "docs"],
])(
  "%s missing from the snapshot reads as missing from disk",
  async (_, key) => {
    await runQinoBuild(tmp);
    const { default: snapshot } = await importSnapshot();

    await fs.rm(path.join(tmp, "content", key), { recursive: true });
    const fromFiles = await readTree(setup());
    await fs.rm(path.join(tmp, "content"), { recursive: true });
    const fromSnapshot = await readTree(
      setup(async () => ({ default: withoutPath(snapshot, key) })),
    );

    expect(fromSnapshot).toEqual(fromFiles);
  },
  60_000,
);

test("with incrementalEntries, a newer snapshot rebuilds only the entries whose files changed", async () => {
  await runQinoBuild(tmp);
  const generated = path.join(tmp, "qino/_generated");
  await fs.copyFile(
    path.join(generated, "content-snapshot.js"),
    path.join(generated, "content-snapshot-first.js"),
  );
  await fs.writeFile(
    path.join(tmp, "content/posts/two.md"),
    "---\ntitle: Second\nauthor: authors/jane.json\n---\n",
  );
  await runQinoBuild(tmp);
  const first = await importSnapshot("content-snapshot-first.js");
  const second = await importSnapshot();
  let current = first;
  const parseAuthor = vi.fn(() => undefined);
  const { posts } = setup(async () => current, parseAuthor);

  await posts.getEntries();
  expect(parseAuthor).toHaveBeenCalledTimes(3);
  parseAuthor.mockClear();

  current = second;
  const entries = await posts.getEntries();

  expect(entries.map(({ title }) => title)).toContain("Second");
  expect(parseAuthor).toHaveBeenCalledTimes(1);
}, 60_000);
