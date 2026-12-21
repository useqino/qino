import { createServerFn } from "@tanstack/react-start";

import { postCollection } from "../../qino/posts";
import { freezeAtBuildMiddleware } from "./freeze-at-build-middleware";

// Every post's slug, so a post route finds an unknown one before calling
// `getPost`, whose build-time cache only holds the posts that exist.
export const getPostSlugs = createServerFn({ method: "GET" })
  .middleware([freezeAtBuildMiddleware])
  .handler(() => postCollection.getAllSlugs());
