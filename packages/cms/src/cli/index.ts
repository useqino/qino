#!/usr/bin/env node
import { consola } from "consola";

import { toErrorMessage } from "../lib/errors/to-error-message";
import { assertDirectory } from "../lib/fs/assert-directory";
import { isDirectory } from "../lib/fs/is-directory";
import { watchContent } from "../lib/fs/watch-content";
import { runBuild } from "./build/run-build";
import { check } from "./check/check";
import { lint } from "./lint/lint";
import { load } from "./load/load";

const LINT = "lint";
const CHECK = "check";
const BUILD = "build";
const WATCH = "--watch";

async function main() {
  const [command, ...flags] = process.argv.slice(2);

  switch (command) {
    case LINT: {
      consola.start(`qino ${LINT} starts`);
      const loaded = await load();
      await lint(loaded);
      consola.success(`qino ${LINT} done!`);
      consola.log("");
      return;
    }
    case CHECK: {
      consola.start(`qino ${CHECK} starts`);
      const loaded = await load();
      await check(loaded);
      consola.success(`qino ${CHECK} done!`);
      consola.log("");
      return;
    }
    case BUILD: {
      const loaded = await load();
      if (!flags.includes(WATCH)) return runBuild(loaded);

      const { contentFolder } = loaded.context;
      // Lint's own check, before watching a folder that isn't there.
      await assertDirectory(contentFolder);
      let stopped = false;
      const watcher = watchContent({
        contentFolder,
        onChange: () => runBuild(loaded),
        async onError(err) {
          consola.error(`Error: ${toErrorMessage(err)}`);
          // Nothing is left to watch: fail, so a dev script notices.
          if (!(await isDirectory(contentFolder))) {
            stopped = true;
            watcher.close();
            process.exitCode = 1;
          }
        },
      });
      await watcher.firstRun;
      if (stopped) return;
      consola.info(
        `Watching "${contentFolder}" for changes. A change under qino/ needs a restart.`,
      );
      return;
    }
    default:
      consola.error(
        command
          ? `Unknown command: ${command}`
          : `Usage: qino <command>\n\nCommands:\n  ${LINT}     Validate config, paths, and relations (no content read)\n  ${CHECK}    Validate content against schemas and check local media exists\n  ${BUILD}    Run lint + check, then generate types, the image manifest, and, if enabled, config.json, the llms.txt files and the content snapshot\n           ${WATCH}  Build again whenever the content folder changes`,
      );
      process.exit(1);
  }
}

main().catch((err) => {
  consola.error(`Error: ${toErrorMessage(err)}`);
  process.exit(1);
});
