import type { FileObservation } from "../lib/cache/observe-file";
import type { QinoImage } from "./media";
import type { SupportedFileExtension } from "./utils";

export type FolderEntry = {
  name: string;
  kind: "file" | "folder";
};

export type SizedObservation = {
  /** In bytes. */
  size: number;
  observation: FileObservation;
};

/**
 * Where the runtime reads content from, and how it resolves `contentFolder`
 * for relation root paths, which needs the working directory on disk. A missing file rejects `readText` with
 * an error whose `code` is `"ENOENT"`, as Node's `fs` does, so callers tell it
 * apart from other failures the same way on every source.
 */
export type ContentSource = {
  /** The names of a collection folder's files with `extension`, unsorted. */
  listFiles: (
    folder: string,
    extension: SupportedFileExtension,
  ) => Promise<Array<string>>;
  /** A tree folder's files and subfolders, unsorted. Other kinds are left out. */
  readFolder: (folder: string) => Promise<Array<FolderEntry>>;
  isFile: (filePath: string) => Promise<boolean>;
  /**
   * `contentFolder` as relation values' root paths are matched against:
   * absolute, or from the repository root.
   */
  resolveContentFolder: (contentFolder: string) => string;
  readText: (filePath: string) => Promise<string>;
  /** `undefined` when the file can't be observed, such as when it's missing. */
  observe: (filePath: string) => Promise<FileObservation | undefined>;
  /**
   * A file's version, read synchronously: `ABSENT_FILE_VERSION` when it
   * doesn't exist, or `undefined` when it can't be read.
   */
  readVersionSync: (filePath: string) => string | undefined;
  /** `undefined` when the media file doesn't exist. */
  observeMedia: (filePath: string) => Promise<SizedObservation | undefined>;
  /** Rejects when images can't be decoded here, such as without sharp's binary. */
  loadImageDecoder: () => Promise<unknown>;
  decodeImage: (
    filePath: string,
    src: string,
    observation: FileObservation,
  ) => Promise<QinoImage>;
};

export type LoadContentSource = () => Promise<ContentSource>;
