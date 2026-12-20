import { createServerFn } from "@tanstack/react-start";

import { authorCollection } from "../../qino/collections/authors";
import { postCollection } from "../../qino/collections/posts";
import { homeItem } from "../../qino/items/home";
import { docsTree } from "../../qino/trees/docs";
import { toHast } from "./to-hast";

export const getHome = createServerFn({ method: "GET" }).handler(async () => {
  const { title, tagline, markdown } = await homeItem.getEntry();
  const posts = await postCollection.getEntries();
  const authors = await authorCollection.getEntries();
  return {
    title,
    tagline,
    body: await toHast(markdown),
    posts: posts.map(({ title, _meta }) => ({ title, slug: _meta.slug })),
    authors: authors.map(({ name, _meta }) => ({ name, slug: _meta.slug })),
    docs: await docsTree.getFlatTree(),
  };
});
