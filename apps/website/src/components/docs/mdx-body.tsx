import { useMemo } from "react";

import { type MdxComponents, renderMdxTree } from "./render-mdx-tree";

type MdxBodyProps = {
  /** The JSON `toMdxTree` returns. */
  tree: string;
  components: MdxComponents;
};

/** Renders a tree from `toMdxTree` with `renderMdxTree`. */
export function MdxBody({ tree, components }: MdxBodyProps) {
  // Pages re-render as the reader scrolls, such as the docs page's table of
  // contents: the body is built again only when its tree changes.
  return useMemo(() => renderMdxTree(tree, components), [tree, components]);
}
