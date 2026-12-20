import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { authorCollection } from "../../qino/collections/authors";

export const getAuthor = createServerFn({ method: "GET" })
  .validator(z.string())
  .handler(async ({ data: slug }) => {
    if (!(await authorCollection.getAllSlugs()).includes(slug)) {
      throw notFound();
    }

    const { name, bio } = await authorCollection.getEntry(slug);
    // Shows the page was rendered for this request, not prerendered.
    return { name, bio, renderedAt: new Date().toISOString() };
  });
