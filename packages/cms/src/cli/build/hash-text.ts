import { createHash } from "node:crypto";

/** A short hash of `text`, as a content snapshot file's version. */
export function hashText(text: string) {
  return createHash("sha256").update(text).digest("base64url").slice(0, 22);
}
