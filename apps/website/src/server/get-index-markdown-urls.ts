import { createServerFn } from "@tanstack/react-start";

import { docsTree } from "../../qino/docs";
import { postCollection } from "../../qino/posts";
import { freezeAtBuildMiddleware } from "./freeze-at-build-middleware";

// The index pages' Markdown URLs, for their heads.
export const getIndexMarkdownUrls = createServerFn({ method: "GET" })
  .middleware([freezeAtBuildMiddleware])
  .handler(() => ({
    docs: docsTree.getMarkdownUrl(),
    blog: postCollection.getMarkdownUrl(),
  }));
