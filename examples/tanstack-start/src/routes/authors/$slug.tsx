import { createFileRoute } from "@tanstack/react-router";

import { getAuthor } from "../../server/get-author";

// Left out of the prerender in `vite.config.ts`: the Worker renders it on
// each request.
export const Route = createFileRoute("/authors/$slug")({
  loader: ({ params }) => getAuthor({ data: params.slug }),
  component: Author,
});

function Author() {
  const { name, bio, renderedAt } = Route.useLoaderData();
  return (
    <main>
      <h1>{name}</h1>
      <p>{bio}</p>
      <p>
        Rendered on request at <time dateTime={renderedAt}>{renderedAt}</time>
      </p>
    </main>
  );
}
