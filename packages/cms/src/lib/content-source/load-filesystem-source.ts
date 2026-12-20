import type { ContentSource } from "../../types/content-source";

let filesystemSource: Promise<ContentSource> | undefined;

/**
 * Loads the source that reads content from disk. One serves the whole process,
 * so caches keyed by file path, such as decoded images, stay shared.
 */
export function loadFilesystemSource() {
  filesystemSource ??= import("./create-filesystem-source").then((module) =>
    module.createFilesystemSource(),
  );
  return filesystemSource;
}
