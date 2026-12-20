import { z } from "zod";

import qino from "../";

export const authorCollection = qino.defineCollection({
  directory: "authors",
  extension: ".json",
  schema: z.object({ name: z.string(), bio: z.string() }).strict(),
});
