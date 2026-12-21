import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, join } from "node:path";

/**
 * Starts a server that writes the static server function results the Worker
 * sends while the build prerenders, under `clientDir`, and returns its URL.
 * It doesn't keep the build running.
 */
export async function startStaticResultCollector(clientDir: string) {
  const server = createServer(async (request, response) => {
    const path = request.url ?? "";
    if (
      request.method != "PUT" ||
      !/^\/__tsr\/staticServerFnCache\/[0-9a-f]{40}\.json$/.test(path)
    ) {
      response.writeHead(400).end();
      return;
    }
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk);
    const file = join(clientDir, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, Buffer.concat(chunks));
    response.writeHead(204).end();
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  server.unref();
  const address = server.address();
  if (!address || typeof address == "string") {
    throw new Error("The static result collector has no port");
  }
  return `http://127.0.0.1:${address.port}`;
}
