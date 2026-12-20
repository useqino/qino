import fs from "node:fs/promises";
import nodePath from "node:path";

import type { ContentSource, FolderEntry } from "../../types/content-source";
import { readFileVersionSync } from "../cache/read-file-version-sync";
import { isFile } from "../fs/is-file";
import { readTextFile } from "../fs/read-text-file";
import { getImageData } from "../media/get-image-data";
import { loadSharp } from "../media/load-sharp";
import { globCollectionPaths } from "./glob-collection-paths";
import { observeSize } from "./observe-size";

/**
 * Reads content from disk. Only `loadFilesystemSource` imports this module, and
 * dynamically, so `node:fs`, `tinyglobby`, and sharp stay out of a bundle that
 * never reads files.
 */
export function createFilesystemSource() {
  return {
    listFiles: (folder, extension) =>
      globCollectionPaths({ absoluteDirPath: folder, extension }),
    async readFolder(folder) {
      const dirents = await fs.readdir(folder, { withFileTypes: true });
      const entries: Array<FolderEntry> = [];
      for (const dirent of dirents) {
        if (dirent.isFile()) entries.push({ name: dirent.name, kind: "file" });
        if (dirent.isDirectory()) {
          entries.push({ name: dirent.name, kind: "folder" });
        }
      }
      return entries;
    },
    isFile,
    // From the working directory, as the CLI runs from the project's root.
    resolveContentFolder: (contentFolder) => nodePath.resolve(contentFolder),
    readText: readTextFile,
    async observe(filePath) {
      const observed = await observeSize(filePath).catch(() => undefined);
      return observed?.observation;
    },
    readVersionSync: readFileVersionSync,
    observeMedia: (filePath) =>
      observeSize(filePath).catch((cause: NodeJS.ErrnoException) => {
        if (cause?.code == "ENOENT") return undefined;
        throw cause;
      }),
    loadImageDecoder: loadSharp,
    decodeImage: getImageData,
  } satisfies ContentSource;
}
