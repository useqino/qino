import { createServerFn } from "@tanstack/react-start";

import { postCollection } from "../../qino/posts";
import { freezeAtBuildMiddleware } from "./freeze-at-build-middleware";

export const getPosts = createServerFn({ method: "GET" })
  .middleware([freezeAtBuildMiddleware])
  .handler(async () => {
    const posts = await postCollection.getEntries();

    return posts.map(({ _meta, _stats, title, description, publishedOn }) => ({
      slug: _meta.slug,
      title,
      description,
      publishedOn,
      _stats,
    }));
  });
