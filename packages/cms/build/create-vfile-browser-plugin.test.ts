import path from "node:path";

import { expect, test } from "vitest";

import { createVfileBrowserPlugin } from "./create-vfile-browser-plugin";

type ResolveId = (source: string, importer?: string) => string | undefined;

const resolveId = createVfileBrowserPlugin().resolveId as ResolveId;
const vfile = path.join("/repo", "node_modules", "vfile");

test.each(["#minpath", "#minproc", "#minurl"])(
  "resolves vfile's %s to its browser variant",
  (source) => {
    expect(resolveId(source, path.join(vfile, "lib", "index.js"))).toBe(
      path.join(vfile, "lib", `${source.slice(1)}.browser.js`),
    );
  },
);

test("leaves other imports, and the same names from other packages, to the default resolution", () => {
  expect(
    resolveId("./minpath.js", path.join(vfile, "lib", "index.js")),
  ).toBeUndefined();
  expect(
    resolveId("#minpath", "/repo/node_modules/other/lib/index.js"),
  ).toBeUndefined();
  expect(resolveId("#minpath")).toBeUndefined();
});
