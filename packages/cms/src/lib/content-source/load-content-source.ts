import type { ContentSource } from "../../types/content-source";

let filesystemSource: Promise<ContentSource> | undefined;

/**
 * Loads the source the runtime reads content from. One filesystem source
 * serves the whole process, so caches keyed by file path, such as decoded
 * images, stay shared.
 */
export function loadContentSource() {
  filesystemSource ??= import("./create-filesystem-source").then((module) =>
    module.createFilesystemSource(),
  );
  return filesystemSource;
}
