import { getExtension } from "./get-extension";

export function removeExtension(path: string) {
  const ext = getExtension(path);
  return ext ? path.slice(0, -ext.length) : path;
}
