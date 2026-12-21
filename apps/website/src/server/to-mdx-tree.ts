import type { Nodes } from "mdast";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

import { rehypeCodeTitle } from "./rehype-code-title";
import { rehypeStripPositions } from "./rehype-strip-positions";
import { remarkLiteralMdx } from "./remark-literal-mdx";

// MDX's JSX elements, which `remark-rehype` keeps as they are for
// `renderMdxTree` to render. `remarkLiteralMdx` leaves no other MDX node.
const MDX_NODES: Array<Nodes["type"]> = [
  "mdxJsxFlowElement",
  "mdxJsxTextElement",
];

const processor = unified()
  .use(remarkParse)
  .use(remarkMdx)
  .use(remarkGfm)
  .use(remarkLiteralMdx)
  .use(remarkRehype, { passThrough: MDX_NODES })
  .use(rehypeSlug)
  .use(rehypeAutolinkHeadings, { behavior: "wrap" })
  .use(rehypeHighlight)
  .use(rehypeCodeTitle)
  .use(rehypeStripPositions);

/**
 * An MDX body as an HTML syntax tree, in JSON, which `MdxBody` turns into
 * elements without evaluating code. A server function returns it as one
 * string: serialized node by node, the tree would weigh twice as much in each
 * page's HTML.
 */
export async function toMdxTree(markdown: string) {
  return JSON.stringify(await processor.run(processor.parse(markdown)));
}
