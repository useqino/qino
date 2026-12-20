// Reads content through the built `dist` on Node, as a site does. Loading the
// filesystem source must not run anything else, such as the CLI's entry chunk.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const { initQino } = await import(
  new URL("../dist/index.mjs", import.meta.url)
);
const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "qino-check-dist-"));

try {
  await fs.mkdir(path.join(tmp, "posts"));
  await fs.writeFile(
    path.join(tmp, "posts/hello.json"),
    '{ "title": "Hello" }',
  );
  const posts = initQino({
    contentFolder: tmp,
    mediaFolder: tmp,
  }).defineCollection({
    directory: "posts",
    extension: ".json",
    schema: {
      "~standard": {
        version: 1,
        vendor: "check-dist",
        validate: (value) => ({ value }),
      },
    },
  });

  const slugs = await posts.getAllSlugs();
  if (JSON.stringify(slugs) != '["hello"]') {
    throw new Error(
      `dist read the slugs ${JSON.stringify(slugs)}, not ["hello"].`,
    );
  }
} finally {
  await fs.rm(tmp, { recursive: true, force: true });
}
