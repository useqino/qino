import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { getDefaultSerovalPlugins } from "@tanstack/start-client-core";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { toJSONAsync } from "seroval";

import { getPrerenderCollector } from "@/lib/get-prerender-collector";
import { getStaticResultPath } from "./get-static-result-path";

// What `staticFunctionMiddleware` reads from a call, which Start's types don't
// declare: the result, and the context sent to the client.
type CallResult = { result?: unknown };
type CallContext = { sendContext?: unknown };

/**
 * `staticFunctionMiddleware`, whose results the build freezes for the browser
 * to fetch. Its own step writes them with `node:fs`, which workerd lacks, so
 * this sends each to the build's collector, which writes the same file.
 */
export const freezeAtBuildMiddleware = createMiddleware({ type: "function" })
  .middleware([staticFunctionMiddleware])
  .server(async (ctx) => {
    const response = await ctx.next();
    const collector = getPrerenderCollector(getRequest());
    if (collector) {
      const path = await getStaticResultPath({
        functionId: ctx.serverFnMeta.id,
        data: ctx.data,
      });
      const body = JSON.stringify(
        await toJSONAsync(
          {
            result: (response as CallResult).result,
            context: (ctx as CallContext).sendContext,
          },
          { plugins: getDefaultSerovalPlugins() },
        ),
      );
      const sent = await fetch(new URL(path, collector), {
        method: "PUT",
        body,
      });
      if (!sent.ok) throw new Error(`The build couldn't write ${path}`);
    }
    return response;
  });
