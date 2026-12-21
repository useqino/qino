import { negotiateMarkdown } from "@qino/cms";

import { getPrerenderCollector } from "../lib/get-prerender-collector";
import { notFoundPages } from "../lib/not-found-pages";
import { getNotFoundPage } from "./get-not-found-page";
import { getPageMarkdownLink } from "./get-page-markdown-link";

export type Assets = {
  fetch: (input: Request | string) => Promise<Response>;
};

/** Renders a request with TanStack Start. */
export type Render = (request: Request) => Response | Promise<Response>;

/**
 * Serves the prerendered site, negotiating Markdown on pages that have it, and
 * answers an unknown path with the nearest not-found page, or qino's Markdown
 * 404 when the request wants Markdown. Start renders what no file answers,
 * `/contentlayer-exit?repo=`, and every request the build prerenders.
 */
export async function handleRequest(
  request: Request,
  assets: Assets,
  render: Render,
) {
  const url = new URL(request.url);
  if (getPrerenderCollector(request)) {
    const rendered = await render(request);
    // Start's prerenderer fails on a 404, which a not-found page answers.
    if (notFoundPages.includes(url.pathname) && rendered.status == 404) {
      return new Response(rendered.body, {
        status: 200,
        headers: rendered.headers,
      });
    }
    return rendered;
  }
  // A Markdown URL's trailing-slash form redirects to it, as a page's does.
  if (url.pathname.endsWith(".md/")) {
    url.pathname = url.pathname.replace(/\/+$/, "");
    return Response.redirect(url, 307);
  }
  if (request.method != "GET" && request.method != "HEAD") {
    return assets.fetch(request);
  }
  // The one page that renders per request: the prerendered file is generic.
  if (url.pathname == "/contentlayer-exit" && url.searchParams.has("repo")) {
    return render(request);
  }

  const page = getPageMarkdownLink(url.pathname);
  // Non-null when the request wants Markdown, whatever its loader returns.
  const wantsMarkdown = await negotiateMarkdown(request, async () => "");

  let answer: Response;
  if (page && wantsMarkdown) {
    // The Markdown file's own response, with its caching headers and length.
    const markdownUrl = new URL(page.markdownUrl, url);
    const file = await assets.fetch(new Request(markdownUrl, request));
    answer = file.ok
      ? file
      : ((await negotiateMarkdown(request, async () => null)) ?? file);
  } else {
    answer = await assets.fetch(request);
    // A not-found page's own URL is a miss too, so it never answers 200.
    const missed = answer.status == 404 || notFoundPages.includes(url.pathname);
    if (missed && wantsMarkdown) {
      answer = (await negotiateMarkdown(request, async () => null)) ?? answer;
    } else if (missed) {
      // The nearest not-found page, with the 404 it stands for. It's fetched
      // without the request's conditional headers, and its validators are
      // dropped, so a 404 never turns into a 304.
      const notFoundUrl = new URL(getNotFoundPage(url.pathname), url);
      const notFound = await assets.fetch(
        new Request(notFoundUrl, { method: request.method }),
      );
      if (notFound.ok) {
        answer = new Response(notFound.body, {
          status: 404,
          headers: notFound.headers,
        });
        answer.headers.delete("ETag");
        answer.headers.delete("Last-Modified");
      } else {
        answer = await render(request);
      }
    }
  }
  // A page's answer, and a 404, depend on Accept. Other files don't.
  if (!page && answer.status != 404) return answer;

  const response = new Response(answer.body, answer);
  response.headers.set("Vary", "Accept");
  if (page && answer.ok) response.headers.set("Link", page.link);
  return response;
}
