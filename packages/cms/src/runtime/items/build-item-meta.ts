import { getBaseName } from "../../lib/paths/get-base-name";
import type { ItemEntryMeta } from "../../types/item";
import type { SupportedFileExtension } from "../../types/utils";

type BuildItemMetaParams<Ext extends SupportedFileExtension> = {
  filePath: `${string}${Ext}`;
};

export function buildItemMeta<Ext extends SupportedFileExtension>({
  filePath,
}: BuildItemMetaParams<Ext>) {
  return {
    fileName: getBaseName(filePath) as `${string}${Ext}`,
    filePath: filePath as `${string}${Ext}`,
  } satisfies ItemEntryMeta<Ext>;
}
