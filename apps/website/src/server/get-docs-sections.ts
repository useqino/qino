import { createServerFn } from "@tanstack/react-start";

import { docsTree } from "../../qino/docs";
import { freezeAtBuildMiddleware } from "./freeze-at-build-middleware";
import { getDocsLinks } from "./get-docs-links";

export const getDocsSections = createServerFn({ method: "GET" })
  .middleware([freezeAtBuildMiddleware])
  .handler(async () => {
    const nodes = await docsTree.getTree();

    return Promise.all(
      nodes.map(async (node) => {
        const [{ title, description }, links] = await Promise.all([
          docsTree.getEntry(node.slug),
          getDocsLinks(node),
        ]);
        return { slug: node.slug, title, description, links };
      }),
    );
  });
