import { createFileRoute, Link } from "@tanstack/react-router";

import { MarkdownBody } from "../../components/markdown-body";
import { getPost } from "../../server/get-post";

export const Route = createFileRoute("/posts/$slug")({
  loader: ({ params }) => getPost({ data: params.slug }),
  component: Post,
});

function Post() {
  const { title, cover, author, body } = Route.useLoaderData();
  const { slug } = Route.useParams();
  return (
    <main>
      <h1>{title}</h1>
      <img src={cover.src} width={cover.width} height={cover.height} alt="" />
      <p>
        By{" "}
        <Link to="/authors/$slug" params={{ slug: author.slug }}>
          {author.name}
        </Link>
      </p>
      <MarkdownBody tree={body} />
      <p>
        <a href={`/posts/${slug}.md`}>This page as Markdown</a>
      </p>
    </main>
  );
}
