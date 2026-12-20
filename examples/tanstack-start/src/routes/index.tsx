import { createFileRoute, Link } from "@tanstack/react-router";

import { MarkdownBody } from "../components/markdown-body";
import { getHome } from "../server/get-home";

export const Route = createFileRoute("/")({
  loader: () => getHome(),
  component: Home,
});

function Home() {
  const { title, tagline, body, posts, authors, docs } = Route.useLoaderData();
  return (
    <main>
      <h1>{title}</h1>
      <p>{tagline}</p>
      <MarkdownBody tree={body} />
      <h2>Posts</h2>
      <ul>
        {posts.map((post) => (
          <li key={post.slug}>
            <Link to="/posts/$slug" params={{ slug: post.slug }}>
              {post.title}
            </Link>
          </li>
        ))}
      </ul>
      <h2>Docs</h2>
      <ul>
        {docs.map((node) => (
          <li key={node.slug}>
            <Link to="/docs/$" params={{ _splat: node.slug }}>
              {node.title}
            </Link>
          </li>
        ))}
      </ul>
      <h2>Authors</h2>
      <ul>
        {authors.map((author) => (
          <li key={author.slug}>
            <Link to="/authors/$slug" params={{ slug: author.slug }}>
              {author.name}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
