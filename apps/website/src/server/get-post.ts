import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { z } from "zod";

import { postCollection } from "../../qino/posts";
import { toMdxTree } from "./to-mdx-tree";

export const getPost = createServerFn({ method: "GET" })
  .validator(z.string())
  .middleware([staticFunctionMiddleware])
  .handler(async ({ data: slug }) => {
    const slugs = await postCollection.getAllSlugs();
    if (!slugs.includes(slug)) throw notFound();

    const {
      title,
      description,
      publishedOn,
      updatedOn,
      author,
      markdown,
      _stats,
    } = await postCollection.getEntry(slug);

    return {
      title,
      description,
      publishedOn,
      updatedOn,
      author,
      _stats,
      markdownUrl: postCollection.getMarkdownUrl(slug),
      tree: await toMdxTree(markdown),
    };
  });
