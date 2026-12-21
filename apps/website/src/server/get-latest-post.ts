import { createServerFn } from "@tanstack/react-start";

import { postCollection } from "../../qino/posts";
import { freezeAtBuildMiddleware } from "./freeze-at-build-middleware";
import { readLatestPost } from "./read-latest-post";

/** The newest post, for the hero. `null` before the first post. */
export const getLatestPost = createServerFn({ method: "GET" })
  .middleware([freezeAtBuildMiddleware])
  .handler(() => readLatestPost(postCollection));
