import fs from "node:fs/promises";

import type { ContentSource, FolderEntry } from "../../types/content-source";
import { observeFile } from "../cache/observe-file";
import { readFileVersionSync } from "../cache/read-file-version-sync";
import { isFile } from "../fs/is-file";
import { readTextFile } from "../fs/read-text-file";
import { getImageData } from "../media/get-image-data";
import { loadSharp } from "../media/load-sharp";
import { globCollectionPaths } from "./glob-collection-paths";

/**
 * Reads content from disk. Only `loadContentSource` imports this module, and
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
    readText: readTextFile,
    async observe(filePath) {
      const observedAt = Date.now();
      const stats = await fs
        .stat(filePath, { bigint: true })
        .catch(() => undefined);
      return stats && observeFile(stats, observedAt);
    },
    readVersionSync: readFileVersionSync,
    async observeMedia(filePath) {
      const observedAt = Date.now();
      const stats = await fs
        .stat(filePath, { bigint: true })
        .catch((cause: NodeJS.ErrnoException) => {
          if (cause?.code == "ENOENT") return undefined;
          throw cause;
        });
      return (
        stats && {
          size: Number(stats.size),
          observation: observeFile(stats, observedAt),
        }
      );
    },
    loadImageDecoder: loadSharp,
    decodeImage: getImageData,
  } satisfies ContentSource;
}
