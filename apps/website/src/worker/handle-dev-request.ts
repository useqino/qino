import type { Assets, Render } from "./handle-request";

/**
 * `vite dev` prerenders nothing, so there Start answers what `public/`
 * doesn't, its routes negotiating Markdown.
 */
export async function handleDevRequest(
  request: Request,
  assets: Assets,
  render: Render,
) {
  const file = await assets.fetch(request);
  return file.ok ? file : render(request);
}
