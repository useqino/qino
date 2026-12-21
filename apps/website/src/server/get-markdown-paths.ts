import { docsTree } from "../../qino/docs";
import { postCollection } from "../../qino/posts";

/**
 * The path of every page's Markdown: each docs page's and post's, and the
 * docs and blog index pages'. The build prerenders them all, since nothing
 * serves a Markdown URL the build didn't write.
 */
export async function getMarkdownPaths() {
  const [nodes, postSlugs] = await Promise.all([
    docsTree.getFlatTree(),
    postCollection.getAllSlugs(),
  ]);
  const urls = [
    docsTree.getMarkdownUrl(),
    postCollection.getMarkdownUrl(),
    ...nodes.map(({ slug }) => docsTree.getMarkdownUrl(slug)),
    ...postSlugs.map((slug) => postCollection.getMarkdownUrl(slug)),
  ];
  return urls.map((url) => new URL(url).pathname);
}
