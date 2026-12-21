import { initQino } from "@qino/cms";

import { site } from "../src/lib/site";

export default initQino({
  contentFolder: "content",
  mediaFolder: "public",
  siteUrl: site.url,
  // The Worker prerenders and serves pages in workerd, which has no
  // filesystem holding content/.
  contentSnapshot: () => import("./_generated/content-snapshot.js"),
  cli: {
    build: {
      contentSnapshot: true,
      // Writes public/llms.txt, llms-full.txt and index.md from
      // content/llms.md, and public/docs/llms.txt and public/blog/llms.txt,
      // which llms.txt links.
      llmsTxt: { sections: true },
    },
  },
});
