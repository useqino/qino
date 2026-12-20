import type { Simplify } from "type-fest";

import type {
  META_FIELD_NAME,
  QinoPrimitiveMarker,
  QinoPrimitives,
} from "../data/globals";
import type { DependencyCollector } from "../lib/cache/create-dependency-collector";
import type { PrimitiveCloudConfig } from "./cloud";
import type { LoadContentSource } from "./content-source";
import type { GeneratedFields } from "./generated-fields";
import type { PrimitiveInference } from "./infer";
import type { ResolvedMarkdownConfig } from "./markdown-config";
import type { AnyMediaConfig } from "./media";
import type { PageMeta } from "./pages";
import type { Relations } from "./relations";
import type { ResolveDepths, ResolveEntry, UnresolvedMode } from "./resolve";
import type { ObjectSchema } from "./schema";
import type {
  ContentPath,
  EmptyObject,
  GetterOptions,
  SupportedFileExtension,
} from "./utils";
import type { SelectedView, ViewArguments, ViewSelection } from "./views";

export type ItemEntryMeta<
  Ext extends SupportedFileExtension = SupportedFileExtension,
> = {
  fileName: `${string}${Ext}`;
  filePath: `${string}${Ext}`;
};

export type ItemMeta<
  Schema extends ObjectSchema,
  Ext extends SupportedFileExtension = SupportedFileExtension,
  Rels extends Relations<Schema> = Relations<Schema>,
> = {
  readonly is: (typeof QinoPrimitives)["item"];
  readonly instanceId: symbol;
  readonly contentFolder: string;
  readonly loadContentSource: LoadContentSource;
  readonly schema: Schema;
  readonly file: ContentPath;
  readonly extension: Ext;
  readonly relations: Rels;
  readonly resolveDepth: ResolveDepths;
  readonly media: AnyMediaConfig;
  readonly markdown: ResolvedMarkdownConfig;
  readonly cloud?: PrimitiveCloudConfig;
  /** The item's checked `page`, when it declares one. */
  readonly page?: PageMeta;
  readonly readEntry: (
    dependencies?: DependencyCollector,
  ) => Promise<ResolvedItemView<Schema, Ext, Rels>>;
};

// Erased entries, so typed items compare structurally, not by variance.
export type AnyItem = {
  readonly [QinoPrimitiveMarker]: Omit<ItemMeta<ObjectSchema>, "readEntry"> & {
    readonly readEntry: (dependencies?: DependencyCollector) => Promise<
      Record<string, unknown> & {
        [K in typeof META_FIELD_NAME]: ItemEntryMeta;
      }
    >;
  };
  getEntry(options?: GetterOptions<undefined>): Promise<
    Record<string, unknown> & {
      [K in typeof META_FIELD_NAME]: ItemEntryMeta;
    }
  >;
};

export type AnyItemMeta = AnyItem[typeof QinoPrimitiveMarker];

export type Item<
  Schema extends ObjectSchema,
  Ext extends SupportedFileExtension,
  Rels extends Relations<Schema> = object,
  Views extends object = object,
> = PrimitiveInference<Schema, ItemEntryMeta<Ext>, Rels, Views> & {
  readonly [QinoPrimitiveMarker]: ItemMeta<Schema, Ext, Rels>;
  getEntry<Args extends ViewArguments<Views> = []>(
    ...args: Args
  ): Promise<
    SelectedView<
      Schema,
      ItemEntryMeta<Ext>,
      Rels,
      Views,
      ViewSelection<Args[0]>
    >
  >;
  /** The page Markdown of the item's entry page. */
  getPageMarkdown(): Promise<string>;
  /**
   * The Markdown URL of the item's entry page: its URL on `siteUrl`, without a trailing
   * `/`, with `.md` appended, or `/index.md` for `/`.
   */
  getMarkdownUrl(): string;
};

export type ItemFile = {
  [Ext in SupportedFileExtension]: `${ContentPath}${Ext}`;
}[SupportedFileExtension];

export type ExtractItemExtension<F extends string> = F extends `${string}.json`
  ? ".json"
  : F extends `${string}.mdx`
    ? ".mdx"
    : F extends `${string}.markdown`
      ? ".markdown"
      : F extends `${string}.md`
        ? ".md"
        : never;

// An entry as read, before a view resolves its relations.
export type ResolvedItemView<
  Schema extends ObjectSchema,
  Ext extends SupportedFileExtension,
  Rels extends Relations<Schema>,
> = Simplify<
  GeneratedFields<ItemEntryMeta<Ext>> &
    ResolveEntry<Schema, Rels, EmptyObject, UnresolvedMode>
>;
