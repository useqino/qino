/** The last segment of a `/`-separated path, as `path.posix.basename` gives it. */
export function getBaseName(path: string) {
  const trimmed = path.replace(/\/+$/, "");
  if (trimmed == "") return path.startsWith("/") ? "" : path;
  return trimmed.slice(trimmed.lastIndexOf("/") + 1);
}
