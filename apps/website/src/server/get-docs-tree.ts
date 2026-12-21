import { createServerFn } from "@tanstack/react-start";

import { docsTree } from "../../qino/docs";
import { freezeAtBuildMiddleware } from "./freeze-at-build-middleware";
import { toDocsNode } from "./to-docs-node";

export const getDocsTree = createServerFn({ method: "GET" })
  .middleware([freezeAtBuildMiddleware])
  .handler(async () => {
    return (await docsTree.getTree()).map(toDocsNode);
  });
