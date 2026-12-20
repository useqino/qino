import { defineConfig } from "tsdown";

import { createLicensesPlugin } from "./build/create-licenses-plugin";
import { createVfileBrowserPlugin } from "./build/create-vfile-browser-plugin";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    cli: "src/cli/index.ts",
  },
  format: ["esm"],
  dts: true,
  clean: true,
  target: "node22",
  // Code shared by both entries gets its own chunk instead of being exported
  // from one of them: `cli.mjs` runs the CLI when imported, so a site that
  // loads the filesystem source must never import it.
  inputOptions: { preserveEntrySignatures: "strict" },
  // The markdown parser is bundled from devDependencies, so its licenses ship
  // with it.
  plugins: [createLicensesPlugin(), createVfileBrowserPlugin()],
});
