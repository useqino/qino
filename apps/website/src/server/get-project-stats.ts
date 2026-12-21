import { createServerFn } from "@tanstack/react-start";

import { fetchProjectStats } from "@/lib/fetch-project-stats";
import { freezeAtBuildMiddleware } from "./freeze-at-build-middleware";

/**
 * Frozen at build time for prerendered pages, and fetched live when Start
 * renders a page on request. `useProjectStats` refreshes it in the browser.
 */
export const getProjectStats = createServerFn({ method: "GET" })
  .middleware([freezeAtBuildMiddleware])
  .handler(() => fetchProjectStats({ githubToken: process.env.GITHUB_TOKEN }));
