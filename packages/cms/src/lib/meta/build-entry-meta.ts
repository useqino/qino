import type { CollectionEntryMeta } from "../../types/collection";
import type { SupportedFileExtension } from "../../types/utils";
import { getBaseName } from "../paths/get-base-name";
import { joinPath } from "../paths/join-path";
import { removeExtension } from "../paths/remove-extension";

export type BuildMetaParams<Ext extends SupportedFileExtension> = {
  directory: string;
  relativePath: string;
  extension: Ext;
};

export function buildEntryMeta<Ext extends SupportedFileExtension>({
  directory,
  relativePath,
  extension,
}: BuildMetaParams<Ext>) {
  if (!relativePath.endsWith(extension)) {
    throw new Error(`${relativePath} does not end with ${extension}`);
  }

  return {
    slug: removeExtension(relativePath),
    fileName: getBaseName(relativePath) as `${string}${Ext}`,
    filePath: joinPath(directory, relativePath) as `${string}${Ext}`,
  } satisfies CollectionEntryMeta<Ext>;
}
