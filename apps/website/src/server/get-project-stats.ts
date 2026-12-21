import { createServerFn } from "@tanstack/react-start";

import { fetchProjectStats } from "@/lib/fetch-project-stats";
import { freezeAtBuildMiddleware } from "./freeze-at-build-middleware";

/** Build-time snapshot, refreshed in the browser by `useProjectStats`. */
export const getProjectStats = createServerFn({ method: "GET" })
  .middleware([freezeAtBuildMiddleware])
  .handler(() => fetchProjectStats({ githubToken: process.env.GITHUB_TOKEN }));
