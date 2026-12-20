import { getBaseName } from "./get-base-name";

/**
 * A `/`-separated path's extension, from its last `.`, as `path.posix.extname`
 * gives it: none for a name whose only `.` comes first, such as `.env`.
 */
export function getExtension(path: string) {
  const base = getBaseName(path);
  const dot = base.lastIndexOf(".");
  if (dot <= 0 || base == "..") return "";
  return base.slice(dot);
}
