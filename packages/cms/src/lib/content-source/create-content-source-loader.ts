import { ReadsFilesMarker } from "../../data/globals";
import type {
  ContentSnapshotExport,
  ContentSnapshotLoader,
} from "../../types/content-snapshot";
import type { ContentSource } from "../../types/content-source";
import { loadFilesystemSource } from "./load-filesystem-source";
import { readSnapshotSource } from "./read-snapshot-source";

type SourceConfig = {
  contentFolder: string;
  contentSnapshot?: ContentSnapshotLoader;
};

type CurrentSnapshot = {
  snapshot: ContentSnapshotExport;
  source: ContentSource;
};

/**
 * Picks where a qino instance reads content: the content snapshot when
 * `contentSnapshot` is set, files otherwise. The CLI always reads files.
 * The loader is called on every read, which is cheap once the module is
 * imported: a dev server that swaps in a rewritten snapshot is read from
 * then on, and the hashes tell which files changed.
 */
export function createContentSourceLoader({
  contentFolder,
  contentSnapshot,
}: SourceConfig) {
  if (!contentSnapshot) return loadFilesystemSource;
  let current: CurrentSnapshot | undefined;

  return async () => {
    if (Reflect.get(globalThis, ReadsFilesMarker) == true) {
      return loadFilesystemSource();
    }
    const { default: snapshot } = await contentSnapshot();
    if (current?.snapshot != snapshot) {
      current = {
        snapshot,
        source: readSnapshotSource(snapshot, contentFolder),
      };
    }
    return current.source;
  };
}
