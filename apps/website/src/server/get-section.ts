import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { sectionCollection } from "../../qino/sections";
import { freezeAtBuildMiddleware } from "./freeze-at-build-middleware";
import { toMdxTree } from "./to-mdx-tree";

export const getSection = createServerFn({ method: "GET" })
  .validator(z.string())
  .middleware([freezeAtBuildMiddleware])
  .handler(async ({ data: slug }) => {
    const { title, markdown } = await sectionCollection.getEntry(slug);
    return { title, tree: await toMdxTree(markdown) };
  });
