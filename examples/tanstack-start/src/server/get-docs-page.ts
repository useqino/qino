import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { docsTree } from "../../qino/trees/docs";
import { toHast } from "./to-hast";

export const getDocsPage = createServerFn({ method: "GET" })
  .validator(z.string())
  .handler(async ({ data: slug }) => {
    const nodes = await docsTree.getFlatTree();
    if (!nodes.some((node) => node.slug == slug)) throw notFound();

    const { title, markdown } = await docsTree.getEntry(slug);
    const ancestors = await docsTree.getAncestorNodes(slug);
    return {
      title,
      breadcrumbs: ancestors.map(({ slug, title }) => ({ slug, title })),
      body: await toHast(markdown),
    };
  });
