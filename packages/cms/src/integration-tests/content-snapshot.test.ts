import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { z } from "zod";

import { initQino } from "../runtime/qino/init-qino";
import type { ContentSnapshotLoader } from "../types/content-snapshot";
import { createCliProject } from "./create-cli-project";
import { runQinoBuild } from "./run-qino-build";

const exec = promisify(execFile);
const packageRoot = fileURLToPath(new URL("../../", import.meta.url));
const jitiCli = path.join(packageRoot, "node_modules/jiti/lib/jiti-cli.mjs");
const cli = path.join(packageRoot, "src/cli/index.ts");

const SNAPSHOT_LOADER = '() => import("./_generated/content-snapshot.js")';

let tmp: string;

beforeEach(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), "qino-content-snapshot-"));
});

afterEach(async () => {
  await fs.rm(tmp, { recursive: true, force: true });
});

const SNAPSHOT_OPTIONS = `contentSnapshot: ${SNAPSHOT_LOADER}, cli: { build: { contentSnapshot: true } },`;

/**
 * A project with posts relating to authors, the relation by a root path.
 * `options` are added to its `initQino` config.
 */
function createProject(options = SNAPSHOT_OPTIONS) {
  return createCliProject(tmp, {
    "qino/index.ts": `
      import { initQino } from "@qino/cms";
      export default initQino({
        contentFolder: "content",
        mediaFolder: "public",
        ${options}
      });
    `,
    "qino/primitives.ts": `
      import { z } from "zod";
      import qino from "./index";
      export const authors = qino.defineCollection({
        directory: "authors", extension: ".json",
        schema: z.object({ name: z.string() }),
      });
      export const posts = qino.defineCollection({
        directory: "posts", extension: ".md",
        schema: z.object({ title: z.string(), date: z.string(), author: z.string() }),
        relations: { author: authors },
      });
    `,
    "content/authors/jane.json": '{ "name": "Jane" }\n',
    "content/posts/first.md":
      "---\ntitle: First\ndate: 2026-01-01\nauthor: content/authors/jane.json\n---\n\nHello, *world*.\n",
    "content/posts/second.md":
      "---\ntitle: Second\ndate: 2026-02-01\nauthor: authors/jane.json\n---\n\n## A heading\n",
    "content/posts/third.md":
      "---\ntitle: Third\ndate: 2026-03-01\nauthor: authors/jane.json\n---\n",
    "content/posts/.hidden.md": "---\ntitle: Hidden\n---\n",
    "content/posts/notes.txt": "Not a post.\n",
  });
}

/** The project's definitions, read in this process as a deployed site would. */
function setup(contentSnapshot?: ContentSnapshotLoader) {
  const qino = initQino({
    contentFolder: path.join(tmp, "content"),
    mediaFolder: path.join(tmp, "public"),
    contentSnapshot,
  });
  const authors = qino.defineCollection({
    directory: "authors",
    extension: ".json",
    schema: z.object({ name: z.string() }),
  });
  const posts = qino.defineCollection({
    directory: "posts",
    extension: ".md",
    schema: z.object({
      title: z.string(),
      date: z.string(),
      author: z.string(),
    }),
    relations: { author: authors },
    views: (view) => ({
      default: view({}),
      latest: view({ sort: (a, b) => b.date.localeCompare(a.date) }),
    }),
  });
  return { authors, posts };
}

const loadBuiltSnapshot: ContentSnapshotLoader = () =>
  import(path.join(tmp, "qino/_generated/content-snapshot.js"));

async function readAll({ authors, posts }: ReturnType<typeof setup>) {
  return {
    slugs: await posts.getAllSlugs(),
    entries: await posts.getEntries(),
    latest: await posts.getEntries({ view: "latest" }),
    page: await posts.getPaginatedEntries(2, { view: "latest", perPage: 2 }),
    entry: await posts.getEntry("first"),
    author: await authors.getEntry("jane"),
    missing: await posts
      .getEntry("nope")
      .catch((error: Error) => error.message),
  };
}

describe("content snapshot", () => {
  test("collections read the same entries from the snapshot as from files, with the content folder gone", async () => {
    await createProject();
    await runQinoBuild(tmp);
    const fromFiles = await readAll(setup());

    await fs.rm(path.join(tmp, "content"), { recursive: true });
    const fromSnapshot = await readAll(setup(loadBuiltSnapshot));

    expect(fromSnapshot).toEqual(fromFiles);
    expect(fromFiles.slugs).toEqual(["first", "second", "third"]);
    expect(fromFiles.entry.author).toEqual(fromFiles.author);
    expect(fromFiles.page.entries.map(({ title }) => title)).toEqual(["First"]);
  }, 60_000);

  test("a collection in a folder named __proto__ lists its files from the snapshot", async () => {
    await createCliProject(tmp, {
      "qino/index.ts": `
        import { initQino } from "@qino/cms";
        export default initQino({
          contentFolder: "content",
          mediaFolder: "public",
          contentSnapshot: ${SNAPSHOT_LOADER},
          cli: { build: { contentSnapshot: true } },
        });
      `,
      "qino/notes.ts": `
        import { z } from "zod";
        import qino from "./index";
        export const notes = qino.defineCollection({
          directory: "__proto__", extension: ".md", schema: z.object({ title: z.string() }),
        });
      `,
      "content/__proto__/one.md": "---\ntitle: One\n---\n",
    });
    await runQinoBuild(tmp);
    await fs.rm(path.join(tmp, "content"), { recursive: true });

    const notes = initQino({
      contentFolder: path.join(tmp, "content"),
      mediaFolder: path.join(tmp, "public"),
      contentSnapshot: loadBuiltSnapshot,
    }).defineCollection({
      directory: "__proto__",
      extension: ".md",
      schema: z.object({ title: z.string() }),
    });

    expect(await notes.getAllSlugs()).toEqual(["one"]);
  }, 60_000);

  test.each([
    ["inside a repository", true],
    ["outside a repository", false],
  ])(
    "%s, relation root paths from above the project match from the snapshot",
    async (_, isRepository) => {
      if (isRepository) await fs.mkdir(path.join(tmp, ".git"));
      const project = path.join(tmp, "apps/web");
      await createCliProject(project, {
        "qino/index.ts": `
        import { initQino } from "@qino/cms";
        export default initQino({
          contentFolder: "content",
          mediaFolder: "public",
          contentSnapshot: ${SNAPSHOT_LOADER},
          cli: { build: { contentSnapshot: true } },
        });
      `,
        "qino/primitives.ts": `
        import { z } from "zod";
        import qino from "./index";
        export const authors = qino.defineCollection({
          directory: "authors", extension: ".json", schema: z.object({ name: z.string() }),
        });
        export const posts = qino.defineCollection({
          directory: "posts", extension: ".md",
          schema: z.object({ author: z.string() }), relations: { author: authors },
        });
      `,
        "content/authors/jane.json": '{ "name": "Jane" }\n',
        "content/posts/first.md":
          "---\nauthor: apps/web/content/authors/jane.json\n---\n",
      });
      await runQinoBuild(project);
      const snapshot = await fs.readFile(
        path.join(project, "qino/_generated/content-snapshot.js"),
        "utf8",
      );
      // Inside a repository, the path from its root: none from this machine.
      expect(snapshot.includes(tmp)).toBe(!isRepository);
      await fs.rm(path.join(project, "content"), { recursive: true });

      const qino = initQino({
        contentFolder: path.join(project, "content"),
        mediaFolder: path.join(project, "public"),
        contentSnapshot: () =>
          import(path.join(project, "qino/_generated/content-snapshot.js")),
      });
      const authors = qino.defineCollection({
        directory: "authors",
        extension: ".json",
        schema: z.object({ name: z.string() }),
      });
      const posts = qino.defineCollection({
        directory: "posts",
        extension: ".md",
        schema: z.object({ author: z.string() }),
        relations: { author: authors },
      });

      expect((await posts.getEntry("first")).author.name).toBe("Jane");
    },
    60_000,
  );

  test("a snapshot in another format throws, saying to run qino build again", async () => {
    const { posts } = setup(async () => ({
      default: { qinoContentSnapshot: 0 },
    }));

    await expect(posts.getEntries()).rejects.toThrow(
      "The content snapshot is in format 0, but this version of @qino/cms reads format 1. Run `qino build` to write it again.",
    );
  });

  test("qino build writes the snapshot and its types when contentSnapshot is set, in CI too, and prints its size", async () => {
    await createProject();

    const { stdout } = await runQinoBuild(tmp, "true");

    const generated = path.join(tmp, "qino/_generated");
    const snapshot = await fs.readFile(
      path.join(generated, "content-snapshot.js"),
      "utf8",
    );
    expect(snapshot).toMatch(/^\/\/ Generated by qino/u);
    expect(snapshot).toContain('\\"posts/first.md\\"');
    expect(snapshot).not.toContain(".hidden.md");
    expect(snapshot).not.toContain("notes.txt");
    expect(
      await fs.readFile(path.join(generated, "content-snapshot.d.ts"), "utf8"),
    ).toContain('import type { ContentSnapshotLoader } from "@qino/cms";');
    expect(stdout).toMatch(
      /content snapshot written: 4 files, \d+KB, in qino\/_generated\/content-snapshot\.js/u,
    );
  }, 60_000);

  test("qino build writes no snapshot without either option", async () => {
    await createProject("");

    await runQinoBuild(tmp);

    await expect(
      fs.access(path.join(tmp, "qino/_generated/content-snapshot.js")),
    ).rejects.toThrow();
  }, 60_000);

  test("qino build fails with the loader alone, and writes no snapshot", async () => {
    await createProject(`contentSnapshot: ${SNAPSHOT_LOADER},`);

    await expect(runQinoBuild(tmp)).rejects.toThrow(
      "initQino reads a content snapshot, but `qino build` doesn't write one. Set `cli: { build: { contentSnapshot: true } }` on initQino.",
    );
    await expect(
      fs.access(path.join(tmp, "qino/_generated/content-snapshot.js")),
    ).rejects.toThrow();
  }, 60_000);

  test("qino build warns with the build option alone, and writes the snapshot", async () => {
    await createProject("cli: { build: { contentSnapshot: true } },");

    const { stdout, stderr } = await runQinoBuild(tmp);

    expect(stdout + stderr).toContain(
      "`qino build` writes a content snapshot, but initQino doesn't read it.",
    );
    await fs.access(path.join(tmp, "qino/_generated/content-snapshot.js"));
  }, 60_000);

  test("lint, check and build never call the loader, and read files", async () => {
    await createProject(
      'contentSnapshot: () => Promise.reject(new Error("The CLI called the loader.")), cli: { build: { contentSnapshot: true } },',
    );
    const { CI: _, ...env } = process.env;

    for (const command of ["lint", "check", "build"]) {
      await exec(process.execPath, [jitiCli, cli, command], {
        cwd: tmp,
        env: { ...env, CONSOLA_LEVEL: "3" },
      });
    }

    expect(
      await fs.readFile(
        path.join(tmp, "qino/_generated/content-snapshot.js"),
        "utf8",
      ),
    ).toContain('\\"posts/second.md\\"');
  }, 60_000);
});
