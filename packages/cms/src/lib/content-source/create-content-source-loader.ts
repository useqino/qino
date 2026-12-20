import { ReadsFilesMarker } from "../../data/globals";
import type { ContentSnapshotLoader } from "../../types/content-snapshot";
import type { ContentSource } from "../../types/content-source";
import { loadFilesystemSource } from "./load-filesystem-source";
import { loadSnapshotSource } from "./load-snapshot-source";

type SourceConfig = {
  contentFolder: string;
  contentSnapshot?: ContentSnapshotLoader;
};

/**
 * Picks where a qino instance reads content: the content snapshot when
 * `contentSnapshot` is set, files otherwise. The CLI always reads files. The
 * snapshot is imported on the first read, and kept.
 */
export function createContentSourceLoader({
  contentFolder,
  contentSnapshot,
}: SourceConfig) {
  if (!contentSnapshot) return loadFilesystemSource;
  let snapshotSource: Promise<ContentSource> | undefined;

  return () => {
    if (Reflect.get(globalThis, ReadsFilesMarker) == true) {
      return loadFilesystemSource();
    }
    snapshotSource ??= loadSnapshotSource(contentSnapshot, contentFolder);
    return snapshotSource;
  };
}
