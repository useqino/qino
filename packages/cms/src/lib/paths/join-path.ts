import { normalizePath } from "./normalize-path";

/**
 * Joins path segments with `/`, as `path.posix.join` does, on every runtime
 * and OS. `\` reads as `/`, as in `@qino/tooling`'s content paths, so a
 * Windows `contentFolder` such as `C:\site\content` folds `..` segments too. A
 * Windows drive (`C:/`) or network share (`//server/share/`) is a root, which
 * `..` can't climb past.
 */
export function joinPath(...segments: Array<string>) {
  const joined = segments
    .filter((segment) => segment != "")
    .join("/")
    .replaceAll("\\", "/");
  const root = /^(?:[A-Za-z]:\/|\/\/[^/]+\/[^/]+(?:\/|$))/.exec(joined)?.[0];
  if (!root) return normalizePath(joined);

  const rest = normalizePath(`/${joined.slice(root.length)}`);
  return `${root.replace(/\/$/, "")}${rest}`;
}
