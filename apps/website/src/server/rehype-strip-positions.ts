import type { Root, RootContent } from "hast";

type Node = Root | RootContent;

/**
 * Removes the source position of every node and MDX attribute. A server function returns the tree as
 * JSON, where positions would nearly double its size, and nothing renders them.
 */
export function rehypeStripPositions() {
  return function transform(tree: Root) {
    strip(tree);
  };

  function strip(node: Node) {
    delete node.position;
    // MDX's JSX elements keep a position on each attribute too.
    if ("attributes" in node) {
      for (const attribute of node.attributes) delete attribute.position;
    }
    if ("children" in node) node.children.forEach(strip);
  }
}
