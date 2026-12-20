import { ABSENT_FILE_VERSION } from "../../data/globals";
import type { ContentSnapshot } from "../../types/content-snapshot";
import type { ContentSource } from "../../types/content-source";
import { toSnapshotKey } from "./to-snapshot-key";

/**
 * Reads content from a content snapshot. A path the snapshot doesn't hold is
 * missing, as a file absent from disk is: nothing falls back to files.
 */
export function createSnapshotSource(
  snapshot: ContentSnapshot,
  contentFolder: string,
) {
  return {
    async listFiles(folder, extension) {
      // As a `*${extension}` glob matches: files only, dotfiles left out.
      return (getFolder(folder) ?? [])
        .filter(
          ({ name, kind }) =>
            kind == "file" && !name.startsWith(".") && name.endsWith(extension),
        )
        .map(({ name }) => name);
    },
    async readFolder(folder) {
      const entries = getFolder(folder);
      if (!entries) throw toMissingError("scandir", folder);
      return [...entries];
    },
    isFile: async (filePath) => getFile(filePath) != undefined,
    resolveContentFolder: () => snapshot.contentFolder,
    async readText(filePath) {
      const file = getFile(filePath);
      if (!file) throw toMissingError("open", filePath);
      return file.text;
    },
    async observe(filePath) {
      const file = getFile(filePath);
      return file && { version: file.hash, untrusted: false };
    },
    readVersionSync: (filePath) =>
      getFile(filePath)?.hash ?? ABSENT_FILE_VERSION,
    // A snapshot holds no media files: images come from the image manifest.
    observeMedia: async () => undefined,
    loadImageDecoder: () =>
      Promise.reject(
        new Error("A content snapshot holds no images to decode."),
      ),
    decodeImage: () =>
      Promise.reject(
        new Error("A content snapshot holds no images to decode."),
      ),
  } satisfies ContentSource;

  function getFolder(folder: string) {
    return getOwn(snapshot.folders, folder);
  }

  function getFile(filePath: string) {
    return getOwn(snapshot.files, filePath);
  }

  function getOwn<T>(record: Readonly<Record<string, T>>, path: string) {
    const key = toSnapshotKey(contentFolder, path);
    return key != undefined && Object.hasOwn(record, key)
      ? record[key]
      : undefined;
  }

  function rejectDecoding() {
    return Promise.reject(
      new Error("A content snapshot holds no images to decode."),
    );
  }

  /** Node's own error for a missing file, so callers see the same one. */
  function toMissingError(syscall: string, path: string) {
    return Object.assign(
      new Error(`ENOENT: no such file or directory, ${syscall} '${path}'`),
      { code: "ENOENT", syscall, path },
    );
  }
}
