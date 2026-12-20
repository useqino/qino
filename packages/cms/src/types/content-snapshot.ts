import type { FolderEntry } from "./content-source";

/**
 * The default export of the module `qino build` writes to
 * `qino/_generated/content-snapshot.js`. Only qino reads what's inside.
 */
export type ContentSnapshotExport = {
  /** The format version, which `@qino/cms` checks before reading the rest. */
  readonly qinoContentSnapshot: number;
};

/** Imports the content snapshot: `() => import("./_generated/content-snapshot.js")`. */
export type ContentSnapshotLoader = () => Promise<{
  readonly default: ContentSnapshotExport;
}>;

export type SnapshotFile = {
  readonly text: string;
  /** A hash of `text`, which serves as the file's version. */
  readonly hash: string;
};

/**
 * What a content snapshot holds, read once `qinoContentSnapshot` matches.
 * Paths are relative to the content folder, with `/`.
 */
export type ContentSnapshot = ContentSnapshotExport & {
  /** From the repository root, for relation root paths. */
  readonly contentFolder: string;
  /** Folder listings, the content folder's own under `""`. */
  readonly folders: Readonly<Record<string, ReadonlyArray<FolderEntry>>>;
  readonly files: Readonly<Record<string, SnapshotFile>>;
};
