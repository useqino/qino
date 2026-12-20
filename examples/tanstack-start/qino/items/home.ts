import { z } from "zod";

import qino from "../";

export const homeItem = qino.defineItem({
  file: "pages/home.md",
  schema: z.object({ title: z.string(), tagline: z.string() }).strict(),
});
