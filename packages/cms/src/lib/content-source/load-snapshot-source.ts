import { CONTENT_SNAPSHOT_FORMAT } from "../../data/globals";
import type {
  ContentSnapshot,
  ContentSnapshotLoader,
} from "../../types/content-snapshot";
import { createSnapshotSource } from "./create-snapshot-source";

/** Imports the content snapshot, and rejects one in another format. */
export async function loadSnapshotSource(
  contentSnapshot: ContentSnapshotLoader,
  contentFolder: string,
) {
  const { default: snapshot } = await contentSnapshot();
  const format = snapshot?.qinoContentSnapshot;
  // Strict: the module is untyped, and a string "1" isn't format 1.
  if (format !== CONTENT_SNAPSHOT_FORMAT) {
    throw new Error(
      `The content snapshot is in format ${format}, but this version of @qino/cms reads format ${CONTENT_SNAPSHOT_FORMAT}. Run \`qino build\` to write it again.`,
    );
  }
  return createSnapshotSource(snapshot as ContentSnapshot, contentFolder);
}
