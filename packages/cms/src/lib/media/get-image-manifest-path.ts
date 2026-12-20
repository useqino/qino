import {
  IMAGE_MANIFEST_DIR_NAME,
  IMAGE_MANIFEST_FILE_NAME,
} from "../../data/globals";
import { joinPath } from "../paths/join-path";

/**
 * Inside the content folder, so it ships wherever a deploy already ships
 * content for request-time reads.
 */
export function getImageManifestPath(contentFolder: string) {
  return joinPath(
    contentFolder,
    IMAGE_MANIFEST_DIR_NAME,
    IMAGE_MANIFEST_FILE_NAME,
  );
}
