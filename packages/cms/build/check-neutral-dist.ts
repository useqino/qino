// Bundles the built `dist` for a platform without Node APIs, from the entry a
// site imports, and fails on any `node:` import or Node global left on the
// way. The filesystem source's chunk only loads on Node, through a dynamic
// import, so it stays out.
import { builtinModules } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Rolldown } from "tsdown";

import { findNodeReferences } from "./find-node-references";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const builtins = new Set(builtinModules);
const problems = new Set<string>();
const relative = (id: string) => path.relative(packageRoot, id);

const bundle = await Rolldown.rolldown({
  input: path.join(packageRoot, "dist/index.mjs"),
  platform: "neutral",
  logLevel: "silent",
  external: (id) => /[\\/]create-filesystem-source-[^\\/]+\.mjs$/.test(id),
  plugins: [
    {
      name: "qino:node-builtins",
      resolveId(source, importer) {
        const [name = source] = source.split("/");
        if (source.startsWith("node:") || builtins.has(name)) {
          problems.add(`${relative(importer ?? "")} imports "${source}"`);
          return { id: source, external: true };
        }
      },
    },
  ],
});
const { output } = await bundle.generate({ format: "esm" });
await bundle.close();

for (const chunk of output) {
  if (chunk.type != "chunk") continue;
  for (const [id, module] of Object.entries(chunk.modules)) {
    for (const name of findNodeReferences(module.code ?? "")) {
      problems.add(`${relative(id)} uses the Node global "${name}"`);
    }
  }
}

if (problems.size > 0) {
  console.error(
    `dist reaches Node APIs on the path a site without a filesystem imports:\n${[...problems].map((problem) => `- ${problem}`).join("\n")}`,
  );
  process.exit(1);
}
console.log("dist bundles for a platform without Node APIs.");
