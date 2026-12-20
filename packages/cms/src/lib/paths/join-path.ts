import { normalizePath } from "./normalize-path";

/** Joins path segments with `/`, as `path.posix.join` does, on every runtime and OS. */
export function joinPath(...segments: Array<string>) {
  const joined = segments.filter((segment) => segment != "").join("/");
  return normalizePath(joined);
}
