import { normalizePath } from "./normalize-path";

/**
 * Joins path segments with `/`, as `path.posix.join` does, on every runtime
 * and OS. `\` reads as `/`, as in `@qino/tooling`'s content paths, so a
 * Windows `contentFolder` such as `C:\site\content` folds `..` segments too. A
 * leading `\\` or `//` stays, so a Windows network share keeps its root.
 */
export function joinPath(...segments: Array<string>) {
  const joined = segments
    .filter((segment) => segment != "")
    .join("/")
    .replaceAll("\\", "/");
  const normalized = normalizePath(joined);
  return /^\/\/[^/]/.test(joined) ? `/${normalized}` : normalized;
}
