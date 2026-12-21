import startEntry from "@tanstack/react-start/server-entry";

import { type Assets, handleRequest } from "./handle-request";

type Env = { ASSETS: Assets };

// The site's Worker: it serves the prerendered files, and hands TanStack Start
// what no file answers.
export default {
  fetch: (request: Request, env: Env) =>
    handleRequest(request, env.ASSETS, (request) => startEntry.fetch(request)),
};
