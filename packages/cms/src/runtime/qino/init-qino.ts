import { QinoConfigMarker } from "../../data/globals";
import { createContentSourceLoader } from "../../lib/content-source/create-content-source-loader";
import { assertSiteUrl } from "../../lib/pages/assert-site-url";
import type { CliConfig } from "../../types/cli";
import type { CloudConfig } from "../../types/cloud";
import type { Collection } from "../../types/collection";
import type { ContentSnapshotLoader } from "../../types/content-snapshot";
import type { LoadContentSource } from "../../types/content-source";
import type { ExtractItemExtension, Item, ItemFile } from "../../types/item";
import type { MarkdownTocFlag } from "../../types/markdown-toc";
import type { MediaConfig, TaggedRelations } from "../../types/media";
import type { Relations } from "../../types/relations";
import type { ObjectSchema } from "../../types/schema";
import type { StringKeys, Tree } from "../../types/tree";
import type {
  ContentPath,
  EmptyObject,
  SupportedFileExtension,
} from "../../types/utils";
import type { ConfiguredViews } from "../../types/views";
import {
  type DefineCollectionParams,
  defineCollection,
} from "../collections/define-collection";
import { type DefineItemParams, defineItem } from "../items/define-item";
import { type DefineTreeParams, defineTree } from "../trees/define-tree";

export type QinoConfig = {
  readonly contentFolder: string;
  /** Folder serving media at the site root, e.g. `"public"`. */
  readonly mediaFolder: string;
  /** Configures the CLI commands, keyed by command. */
  readonly cli?: CliConfig;
  /**
   * Configures the qino cloud UI. When set, `qino build` writes
   * `qino/_generated/config.json`, describing the config, primitives, schemas
   * (as JSON Schema), and relations. Meant to be committed and read by the
   * cloud UI; `qino check`, and `qino build` in CI, fail when it's stale.
   */
  readonly cloud?: CloudConfig;
  /**
   * Reads content from the content snapshot `qino build` writes, instead of
   * from files, for runtimes without a filesystem:
   * `contentSnapshot: () => import("./_generated/content-snapshot.js")`. When
   * set, every getter reads only the snapshot. `cli.build.contentSnapshot`
   * makes `qino build` write it: set both, or `qino lint` fails. The CLI always
   * reads files, and never calls the loader. See
   * https://www.qino.works/docs/guide/without-a-filesystem.
   */
  readonly contentSnapshot?: ContentSnapshotLoader;
  /**
   * Keeps the entries a collection's `getEntries` builds between calls, and
   * builds again only those whose files changed, checked with one sync stat
   * per file. So does `getPaginatedEntries` on a view that filters or sorts.
   * `augment`, `filter`, and `sort` still run on every call. Meant for a
   * long-running dev server, such as
   * `incrementalEntries: process.env.NODE_ENV == "development"`. Off by
   * default.
   */
  readonly incrementalEntries?: boolean;
  /**
   * The site's origin, such as `"https://example.com"`. Page Markdown makes
   * site-relative links absolute against it. Required by `pages`.
   */
  readonly siteUrl?: string;
};

export type QinoContext = {
  readonly instanceId: symbol;
  /** Where the instance's primitives read content from. */
  readonly loadContentSource: LoadContentSource;
} & QinoConfig;

export function initQino(config: QinoConfig) {
  assertSiteUrl(config.siteUrl);
  const ctx: QinoContext = {
    instanceId: Symbol("qino.instance"),
    loadContentSource: createContentSourceLoader(config),
    ...config,
    // Without a trailing `/`, so links append a path to it.
    ...(config.siteUrl && { siteUrl: new URL(config.siteUrl).origin }),
  };

  return {
    [QinoConfigMarker]: ctx,
    defineCollection<
      S extends ObjectSchema,
      Ext extends SupportedFileExtension,
      const Rels extends Relations<S> = object,
      Dir extends ContentPath = ContentPath,
      const Views extends object = object,
      const SaveEntryAs extends string = never,
      const DisplayEntryAs extends string = never,
      const Media extends MediaConfig<S> = EmptyObject,
      const Stats extends boolean = false,
      Toc extends MarkdownTocFlag = false,
    >(
      params: DefineCollectionParams<
        S,
        Ext,
        Rels,
        Dir,
        Views,
        SaveEntryAs,
        DisplayEntryAs,
        Media,
        Stats,
        Toc
      >,
    ): Collection<
      S,
      Ext,
      TaggedRelations<Rels, Media, Stats, Toc>,
      Dir,
      ConfiguredViews<Views>
    > {
      return defineCollection(ctx, params);
    },
    defineItem<
      S extends ObjectSchema,
      F extends ItemFile,
      const Rels extends Relations<S> = object,
      const Views extends object = object,
      const Media extends MediaConfig<S> = EmptyObject,
      const Stats extends boolean = false,
      Toc extends MarkdownTocFlag = false,
    >(
      params: DefineItemParams<S, F, Rels, Views, Media, Stats, Toc>,
    ): Item<
      S,
      ExtractItemExtension<F>,
      TaggedRelations<Rels, Media, Stats, Toc>,
      ConfiguredViews<Views>
    > {
      return defineItem(ctx, params);
    },
    defineTree<
      S extends ObjectSchema,
      Ext extends SupportedFileExtension,
      Title extends StringKeys<S>,
      const Rels extends Relations<S> = object,
      Dir extends ContentPath = ContentPath,
      const Views extends object = object,
      const SaveEntryAs extends string = never,
      const DisplayEntryAs extends string = never,
      const Media extends MediaConfig<S> = EmptyObject,
      const Stats extends boolean = false,
      Toc extends MarkdownTocFlag = false,
    >(
      params: DefineTreeParams<
        S,
        Ext,
        Title,
        Rels,
        Dir,
        Views,
        SaveEntryAs,
        DisplayEntryAs,
        Media,
        Stats,
        Toc
      >,
    ): Tree<
      S,
      Ext,
      Title,
      TaggedRelations<Rels, Media, Stats, Toc>,
      Dir,
      ConfiguredViews<Views>
    > {
      return defineTree(ctx, params);
    },
  };
}
