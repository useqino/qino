import nodePath from "node:path";

import { findRepositoryRoot } from "./find-repository-root";

/**
 * `contentFolder` as the content snapshot records it for relation root paths:
 * from the repository root, so the snapshot holds no path from the machine
 * that built it. Outside a repository, such as in a Docker build without
 * `.git`, it's absolute, as reading files matches it.
 */
export async function getRepositoryPath(contentFolder: string) {
  const folder = nodePath.resolve(contentFolder);
  const root = await findRepositoryRoot(process.cwd());
  const path = root ? nodePath.relative(root, folder) : folder;
  return path.replaceAll("\\", "/");
}
