import { QinoPrimitiveMarker, QinoPrimitives } from "../data/globals";
import { loadFilesystemSource } from "../lib/content-source/load-filesystem-source";
import type { AnyRelations } from "../types/relations";
import type { ResolveDepths } from "../types/resolve";
import type { AnyTree } from "../types/tree";
import type {
  AnyEntry,
  ContentPath,
  SupportedFileExtension,
} from "../types/utils";
import { DUMMY_CONTENT_FOLDER, DUMMY_INSTANCE_ID } from "./dummy-config";

type MakeDummyTreeOptions = {
  directory: ContentPath;
  extension: SupportedFileExtension;
  instanceId?: symbol;
  store?: Map<string, AnyEntry>;
  relations?: AnyRelations;
};

export function makeDummyTree({
  directory,
  extension,
  instanceId = DUMMY_INSTANCE_ID,
  store = new Map(),
  relations = {},
}: MakeDummyTreeOptions) {
  return {
    [QinoPrimitiveMarker]: {
      is: QinoPrimitives.tree,
      instanceId,
      contentFolder: DUMMY_CONTENT_FOLDER,
      loadContentSource: loadFilesystemSource,
      schema: {} as never,
      directory,
      extension,
      titleField: "title",
      orderFileName: "_order.json",
      relations,
      resolveDepth: {} as ResolveDepths,
      media: {},
      markdown: { stats: false, toc: false, media: [] },
      readEntry: async (slug: string) => {
        const found = store.get(slug);
        if (!found) throw new Error(`ENOENT: ${directory}/${slug}`);
        return found as never;
      },
    },
    getTree: (async () => []) as never,
    getFlatTree: async () => [],
    getEntries: async () => [],
    getEntry: (async () => {
      throw new Error("not implemented");
    }) as never,
    getAncestorNodes: async () => [],
    getNextNode: async () => null,
    getPreviousNode: async () => null,
  } as AnyTree;
}
