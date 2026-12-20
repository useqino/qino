import { CONTENT_SNAPSHOT_FORMAT } from "../../data/globals";
import type {
  ContentSnapshot,
  ContentSnapshotExport,
} from "../../types/content-snapshot";
import { createSnapshotSource } from "./create-snapshot-source";

/** A source reading the content snapshot, which must be in this format. */
export function readSnapshotSource(
  snapshot: ContentSnapshotExport,
  contentFolder: string,
) {
  const format = snapshot?.qinoContentSnapshot;
  // Strict: the module is untyped, and a string "1" isn't format 1.
  if (format !== CONTENT_SNAPSHOT_FORMAT) {
    throw new Error(
      `The content snapshot is in format ${format}, but this version of @qino/cms reads format ${CONTENT_SNAPSHOT_FORMAT}. Run \`qino build\` to write it again.`,
    );
  }
  return createSnapshotSource(snapshot as ContentSnapshot, contentFolder);
}
