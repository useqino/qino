import { joinPath } from "../../lib/paths/join-path";
import type { ContentSource } from "../../types/content-source";
import type { SupportedFileExtension } from "../../types/utils";

type GetOrderFromFileParams = {
  source: ContentSource;
  folder: string;
  fileName: string;
  extension: SupportedFileExtension;
};

export type Order = {
  path: string;
  entries: string[];
};

export async function getOrderFromFile({
  source,
  folder,
  fileName,
  extension,
}: GetOrderFromFileParams) {
  const orderPath = joinPath(folder, fileName);
  if (!(await source.isFile(orderPath))) return;

  const raw = await source.readText(orderPath);

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`${orderPath} is not valid JSON.`, { cause: error });
  }

  if (
    !Array.isArray(parsed) ||
    !parsed.every(
      (entry) => typeof entry == "string" && entry.endsWith(extension),
    )
  ) {
    throw new Error(
      `${orderPath}: expected an array of filenames ending in "${extension}".\nEach filename must end with "${extension}".`,
    );
  }

  return { path: orderPath, entries: parsed } satisfies Order;
}
