import { createServerFn } from "@tanstack/react-start";

import changelog from "../../../../packages/cms/CHANGELOG.md?raw";
import { parseChangelog } from "../lib/parse-changelog";
import { freezeAtBuildMiddleware } from "./freeze-at-build-middleware";

export const getLatestReleases = createServerFn({ method: "GET" })
  .middleware([freezeAtBuildMiddleware])
  .handler(() => parseChangelog(changelog).slice(0, 3));
