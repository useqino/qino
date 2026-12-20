import type { ContentSource } from "../../types/content-source";
import type { FileObservation } from "./observe-file";

/**
 * Whether every file an entry was built from is still as observed. A file
 * observed within 2s of an edit counts as changed, since its stats can't prove
 * otherwise. `versions` keeps each file's version for the call, so files that
 * many entries share are read once.
 */
export function hasUnchangedFiles(
  source: ContentSource,
  dependencies: Map<string, FileObservation>,
  versions: Map<string, string | undefined>,
) {
  for (const [filePath, observation] of dependencies) {
    if (observation.untrusted) return false;
    if (!versions.has(filePath)) {
      versions.set(filePath, source.readVersionSync(filePath));
    }
    if (versions.get(filePath) != observation.version) return false;
  }
  return true;
}
