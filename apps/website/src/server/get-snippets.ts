import { createServerFn } from "@tanstack/react-start";

import { snippetCollection } from "../../qino/snippets";
import { freezeAtBuildMiddleware } from "./freeze-at-build-middleware";
import { highlightSnippet } from "./highlight-snippet";

export const getSnippets = createServerFn({ method: "GET" })
  .middleware([freezeAtBuildMiddleware])
  .handler(async () => {
    const [pipelineFiles, pipelineDefine, pipelineQuery, relationsPosts] =
      await Promise.all(
        [
          "pipeline-files",
          "pipeline-define",
          "pipeline-query",
          "relations-posts",
        ].map(getSnippet),
      );

    return { pipelineFiles, pipelineDefine, pipelineQuery, relationsPosts };
  });

async function getSnippet(slug: string) {
  const { label, markdown } = await snippetCollection.getEntry(slug);
  return { label, html: highlightSnippet(markdown) };
}
