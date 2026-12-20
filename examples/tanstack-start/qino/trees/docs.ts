import { z } from "zod";

import qino from "../";

export const docsTree = qino.defineTree({
  directory: "docs",
  extension: ".md",
  schema: z.object({ title: z.string() }).strict(),
  titleField: "title",
});
