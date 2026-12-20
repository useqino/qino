import { consola } from "consola";

import { check } from "../check/check";
import { lint } from "../lint/lint";
import type { Loaded } from "../load/load";
import { build } from "./build";
import { isCi } from "./is-ci";

/** What `qino build` runs: lint, check, then the generated files. */
export async function runBuild(loaded: Loaded) {
  consola.start("qino build starts");
  await lint(loaded);
  // In CI, a stale config.json fails instead of being rewritten.
  const isConfigFileChecked = isCi();
  await check(loaded, { checkConfigFileFreshness: isConfigFileChecked });
  await build(loaded, { isConfigFileChecked });
  consola.success("qino build done!");
  consola.log("");
}
