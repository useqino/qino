import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

const processor = unified().use(remarkParse).use(remarkRehype);

/**
 * An entry's Markdown as an HTML syntax tree, which a server function can
 * return: it's plain data, and turning it into elements evaluates no code.
 */
export async function toHast(markdown: string) {
  return processor.run(processor.parse(markdown));
}
