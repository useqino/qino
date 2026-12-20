/**
 * Folds `.` and `..` segments and repeated `/`, as `path.posix.normalize`
 * does, without `node:path`: content paths are read the same way on every
 * runtime and OS. Keeps a leading and a trailing `/`.
 */
export function normalizePath(path: string) {
  if (path == "") return ".";

  const isAbsolute = path.startsWith("/");
  const segments: Array<string> = [];
  for (const segment of path.split("/")) {
    if (segment == "" || segment == ".") continue;
    if (segment != "..") segments.push(segment);
    else if (segments.length > 0 && segments.at(-1) != "..") segments.pop();
    else if (!isAbsolute) segments.push("..");
  }

  const joined = segments.join("/");
  if (isAbsolute) return `/${joined}${joined && path.endsWith("/") ? "/" : ""}`;
  const relative = joined || ".";
  return path.endsWith("/") ? `${relative}/` : relative;
}
