import { joinPath } from "../paths/join-path";

/**
 * A path as the runtime builds it, from `contentFolder`, relative to that
 * folder: the key a content snapshot stores it under. `undefined` when the
 * path is outside the content folder.
 */
export function toSnapshotKey(contentFolder: string, filePath: string) {
  const folder = joinPath(contentFolder);
  const path = joinPath(filePath);
  if (path == folder) return "";
  if (folder == ".") {
    return path == ".." || path.startsWith("../") || path.startsWith("/")
      ? undefined
      : path;
  }
  const prefix = folder.endsWith("/") ? folder : `${folder}/`;
  return path.startsWith(prefix) ? path.slice(prefix.length) : undefined;
}
