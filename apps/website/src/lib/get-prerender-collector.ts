import { prerenderHeader } from "./prerender-header";

/**
 * The collector URL a request the build prerenders carries, or `null` for any
 * other request. Only the build's own server is `localhost`, so a request from
 * outside can't make the Worker render, or send results anywhere.
 */
export function getPrerenderCollector(request: Request) {
  const collector = request.headers.get(prerenderHeader);
  if (!collector || !URL.canParse(collector)) return null;
  if (new URL(request.url).hostname != "localhost") return null;
  const url = new URL(collector);
  return url.hostname == "127.0.0.1" ? url : null;
}
