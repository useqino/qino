import nodePath from "node:path";

import { isDirectory } from "../../lib/fs/is-directory";
import { isFile } from "../../lib/fs/is-file";

/**
 * The closest folder from `from` up that holds `.git`, a folder in a
 * repository or a file in a worktree or submodule. `undefined` outside one.
 */
export async function findRepositoryRoot(from: string) {
  let folder = nodePath.resolve(from);
  while (true) {
    const git = nodePath.join(folder, ".git");
    if ((await isDirectory(git)) || (await isFile(git))) return folder;
    const parent = nodePath.dirname(folder);
    if (parent == folder) return undefined;
    folder = parent;
  }
}
