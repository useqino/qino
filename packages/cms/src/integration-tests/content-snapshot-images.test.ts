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
import type { MediaSize } from "../types/media";
import { createImageProject } from "./create-image-project";
import { runQinoBuild } from "./run-qino-build";

type SnapshotModule = { default: ContentSnapshot };

type SetupOptions = {
  contentSnapshot?: ContentSnapshotLoader;
  avatarSize?: MediaSize;
};

// `loadSharp` keeps its first import, so a later call doesn't import again:
// both are counted.
const sharpImports = vi.hoisted(() => ({ count: 0, loads: 0 }));

vi.mock("../lib/media/load-sharp", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../lib/media/load-sharp")>();
  return {
    loadSharp: () => {
      sharpImports.loads += 1;
      return actual.loadSharp();
    },
  };
});

// A runtime without sharp: qino build, in a child process, still has it.
vi.mock("sharp", () => {
  sharpImports.count += 1;
  throw new Error("sharp isn't available here.");
});

let tmp: string;

beforeEach(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), "qino-snapshot-images-"));
  const { default: sharp } =
    await vi.importActual<typeof import("sharp")>("sharp");
  await createImageProject(tmp, {
    images: {
      "cover.webp": await sharp({
        create: { width: 32, height: 16, channels: 3, background: "#00f" },
      })
        .webp()
        .toBuffer(),
      // Noise, so the file is over 50KB, the smallest size a rule takes.
      "avatars/jane.png": await sharp({
        create: {
          width: 256,
          height: 256,
          channels: 3,
          background: "#000",
          noise: { type: "gaussian", mean: 128, sigma: 60 },
        },
      })
        .png()
        .toBuffer(),
    },
  });
  await fs.writeFile(
    path.join(tmp, "qino/index.ts"),
    `
      import { initQino } from "@qino/cms";
      export default initQino({
        contentFolder: "content",
        mediaFolder: "public",
        contentSnapshot: () => import("./_generated/content-snapshot.js"),
        cli: { build: { contentSnapshot: true } },
      });
    `,
  );
  await runQinoBuild(tmp);
  sharpImports.count = 0;
});

afterEach(async () => {
  await fs.rm(tmp, { recursive: true, force: true });
});

/** The project's definitions, read in this process as a deployed site would. */
function setup({ contentSnapshot, avatarSize }: SetupOptions = {}) {
  const qino = initQino({
    contentFolder: path.join(tmp, "content"),
    mediaFolder: path.join(tmp, "public"),
    contentSnapshot,
  });
  const authors = qino.defineCollection({
    directory: "authors",
    extension: ".json",
    schema: z.object({ name: z.string(), avatar: z.string() }),
    media: {
      avatar: {
        accepted: "image/png",
        maxSize: avatarSize ?? "1MB",
        parse: (value) => value.replace(/^\[\[(.+)\]\]$/u, "/avatars/$1"),
      },
    },
  });
  return qino.defineCollection({
    directory: "posts",
    extension: ".md",
    schema: z.object({
      title: z.string(),
      cover: z.string(),
      author: z.string(),
    }),
    relations: { author: authors },
    media: { cover: { accepted: "image/webp", maxSize: "5MB" } },
    views: (view) => ({ default: view({}) }),
  });
}

async function importSnapshot() {
  const module = (await import(
    path.join(tmp, "qino/_generated/content-snapshot.js")
  )) as SnapshotModule;
  return module.default;
}

function readHello(posts: ReturnType<typeof setup>) {
  return posts.getEntry("hello").catch((error: Error) => error.message);
}

test("image fields read the snapshot's image manifest, never the media folder or sharp", async () => {
  const fromFiles = await readHello(setup());
  const snapshot = await importSnapshot();
  // A different cover in the media folder: reading it would change the data.
  await fs.copyFile(
    path.join(tmp, "public/avatars/jane.png"),
    path.join(tmp, "public/cover.webp"),
  );
  await fs.rm(path.join(tmp, "content"), { recursive: true });
  sharpImports.count = 0;
  sharpImports.loads = 0;

  const fromSnapshot = await readHello(
    setup({ contentSnapshot: async () => ({ default: snapshot }) }),
  );

  expect(fromSnapshot).toEqual(fromFiles);
  expect(fromSnapshot).toMatchObject({
    cover: { src: "/cover.webp", width: 32, height: 16 },
    author: { avatar: { src: "/avatars/jane.png", width: 256, height: 256 } },
  });
  expect(sharpImports).toEqual({ count: 0, loads: 0 });
}, 60_000);

test("a size rule fails against the manifest's size as against the file's", async () => {
  const fromFiles = await readHello(setup({ avatarSize: "50KB" }));
  const snapshot = await importSnapshot();
  await fs.rm(path.join(tmp, "content"), { recursive: true });

  const fromSnapshot = await readHello(
    setup({
      contentSnapshot: async () => ({ default: snapshot }),
      avatarSize: "50KB",
    }),
  );

  expect(fromFiles).toMatch(
    /"\/avatars\/jane\.png" is \d+KB, over the 50KB limit\./u,
  );
  expect(fromSnapshot).toBe(fromFiles);
}, 60_000);

test("an image missing from the manifest fails as a missing image does without files", async () => {
  const manifestPath = path.join(tmp, "content/.qino/images.json");
  const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  const coverKey = Object.keys(manifest).find((key) => key.includes("cover"));
  delete manifest[coverKey as string];
  const text = `${JSON.stringify(manifest, null, 2)}\n`;
  await fs.writeFile(manifestPath, text);
  await fs.rm(path.join(tmp, "public/cover.webp"));
  const fromFiles = await readHello(setup());
  const snapshot = await importSnapshot();
  await fs.rm(path.join(tmp, "content"), { recursive: true });

  const fromSnapshot = await readHello(
    setup({
      contentSnapshot: async () => ({
        default: {
          ...snapshot,
          files: {
            ...snapshot.files,
            ".qino/images.json": { text, hash: "edited" },
          },
        },
      }),
    }),
  );

  expect(fromFiles).toMatch(/"\/cover\.webp" doesn't exist in /u);
  expect(fromSnapshot).toBe(fromFiles);
}, 60_000);
