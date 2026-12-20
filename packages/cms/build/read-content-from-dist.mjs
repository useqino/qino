// Reads content through the built `dist` on Node, as a site does: the
// filesystem source loads, and sharp decodes an image field. Loading them must
// not run anything else, such as the CLI's entry chunk.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import sharp from "sharp";

const { initQino } = await import(
  new URL("../dist/index.mjs", import.meta.url)
);
const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "qino-check-dist-"));

try {
  await fs.mkdir(path.join(tmp, "posts"));
  await fs.writeFile(
    path.join(tmp, "posts/hello.json"),
    '{ "title": "Hello", "cover": "/cover.png" }',
  );
  await sharp({
    create: { width: 3, height: 2, channels: 3, background: "#00f" },
  }).toFile(path.join(tmp, "cover.png"));
  const posts = initQino({
    contentFolder: tmp,
    mediaFolder: tmp,
  }).defineCollection({
    directory: "posts",
    extension: ".json",
    media: { cover: { accepted: "image/png", maxSize: "1MB" } },
    schema: {
      "~standard": {
        version: 1,
        vendor: "check-dist",
        validate: (value) => ({ value }),
      },
    },
  });

  const { cover } = await posts.getEntry("hello");
  if (cover?.width != 3 || cover?.height != 2) {
    throw new Error(`dist read the cover ${JSON.stringify(cover)}, not 3×2.`);
  }
} finally {
  await fs.rm(tmp, { recursive: true, force: true });
}
