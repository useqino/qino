import { z } from "zod";

import qino from "../";
import { authorCollection } from "./authors";

export const postCollection = qino.defineCollection({
  directory: "posts",
  extension: ".md",
  schema: z
    .object({ title: z.string(), cover: z.string(), author: z.string() })
    .strict(),
  pages: { index: "/posts", entry: "/posts/{slug}", title: "Posts" },
  relations: { author: authorCollection },
  media: { cover: { accepted: "image/webp", maxSize: "200KB" } },
});
