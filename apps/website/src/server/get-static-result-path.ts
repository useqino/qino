import { sha1Hash } from "./sha1-hash";
import { toFilenameSafeString } from "./to-filename-safe-string";

type StaticResultPathOptions = { functionId: string; data: unknown };

/**
 * The file `staticFunctionMiddleware` fetches in the browser for a call, as
 * `@tanstack/start-static-server-functions` 1.167.45 names it.
 */
export async function getStaticResultPath({
  functionId,
  data,
}: StaticResultPathOptions) {
  const hash = await sha1Hash(`${functionId}__${toFilenameSafeString(data)}`);
  return `/__tsr/staticServerFnCache/${hash}.json`;
}
