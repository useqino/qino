import startEntry from "@tanstack/react-start/server-entry";

import { handleDevRequest } from "./handle-dev-request";
import { type Assets, handleRequest } from "./handle-request";

type Env = { ASSETS: Assets };

// Start, given a copy of the request: workerd's own has immutable headers,
// and `htmlFallbackMiddleware` edits `Accept`.
const render = (request: Request) => startEntry.fetch(new Request(request));

// The site's Worker: it serves the prerendered files, and hands TanStack Start
// what no file answers.
export default {
  fetch: (request: Request, env: Env) =>
    import.meta.env.DEV
      ? handleDevRequest(request, env.ASSETS, render)
      : handleRequest(request, env.ASSETS, render),
};
