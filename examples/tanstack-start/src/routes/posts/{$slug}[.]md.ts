import { negotiateMarkdown } from "@qino/cms";
import { createFileRoute } from "@tanstack/react-router";

import { postCollection } from "../../../qino/collections/posts";

// A post's page Markdown, which the Worker renders on each request.
export const Route = createFileRoute("/posts/{$slug}.md")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const slugs = await postCollection.getAllSlugs();
        const load = () =>
          slugs.includes(params.slug)
            ? postCollection.getPageMarkdown(params.slug)
            : null;
        // Never `null`: a path ending in `.md` always wants Markdown.
        return (
          (await negotiateMarkdown(request, load)) ??
          new Response(null, { status: 500 })
        );
      },
    },
  },
});
