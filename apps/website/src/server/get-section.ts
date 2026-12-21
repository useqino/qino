import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { z } from "zod";

import { sectionCollection } from "../../qino/sections";
import { toMdxTree } from "./to-mdx-tree";

export const getSection = createServerFn({ method: "GET" })
  .validator(z.string())
  .middleware([staticFunctionMiddleware])
  .handler(async ({ data: slug }) => {
    const { title, markdown } = await sectionCollection.getEntry(slug);
    return { title, tree: await toMdxTree(markdown) };
  });
