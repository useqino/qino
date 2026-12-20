/**
 * Whether a tree walks into a subfolder. A tree at the project root would
 * otherwise walk dependencies and tooling folders.
 */
export function isWalkedFolder(name: string) {
  return name != "node_modules" && !name.startsWith(".");
}
