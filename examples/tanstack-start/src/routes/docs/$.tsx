import { createFileRoute, Link } from "@tanstack/react-router";

import { MarkdownBody } from "../../components/markdown-body";
import { getDocsPage } from "../../server/get-docs-page";

export const Route = createFileRoute("/docs/$")({
  loader: ({ params }) => getDocsPage({ data: params._splat ?? "" }),
  component: DocsPage,
});

function DocsPage() {
  const { title, breadcrumbs, body } = Route.useLoaderData();
  return (
    <main>
      <nav aria-label="Breadcrumbs">
        {breadcrumbs.map((node) => (
          <Link key={node.slug} to="/docs/$" params={{ _splat: node.slug }}>
            {node.title}
          </Link>
        ))}
      </nav>
      <h1>{title}</h1>
      <MarkdownBody tree={body} />
    </main>
  );
}
