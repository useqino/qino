import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { postCollection } from "../../qino/collections/posts";
import { toHast } from "./to-hast";

export const getPost = createServerFn({ method: "GET" })
  .validator(z.string())
  .handler(async ({ data: slug }) => {
    if (!(await postCollection.getAllSlugs()).includes(slug)) throw notFound();

    const { title, cover, author, markdown } =
      await postCollection.getEntry(slug);
    return {
      title,
      cover,
      author: { name: author.name, slug: author._meta.slug },
      body: await toHast(markdown),
    };
  });
