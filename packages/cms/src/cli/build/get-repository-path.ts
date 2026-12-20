import nodePath from "node:path";

import { findRepositoryRoot } from "./find-repository-root";

/**
 * `contentFolder` from the repository root, as relation root paths are
 * written, or from the working directory outside a repository. Never
 * absolute, so the snapshot holds no path from the machine that built it.
 */
export async function getRepositoryPath(contentFolder: string) {
  const root = (await findRepositoryRoot(process.cwd())) ?? process.cwd();
  return nodePath
    .relative(root, nodePath.resolve(contentFolder))
    .replaceAll("\\", "/");
}
