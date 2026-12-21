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

// MDX's JSX and expressions, which `remark-rehype` keeps as they are for
// `MdxBody` to render.
const MDX_NODES: Array<Nodes["type"]> = [
  "mdxFlowExpression",
  "mdxJsxFlowElement",
  "mdxJsxTextElement",
  "mdxTextExpression",
  "mdxjsEsm",
];

const processor = unified()
  .use(remarkParse)
  .use(remarkMdx)
  .use(remarkGfm)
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
