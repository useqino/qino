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
import type { PagesMeta } from "./pages";
import type { Relations } from "./relations";
import type { ResolveDepths, ResolveEntry, UnresolvedMode } from "./resolve";
import type { ObjectSchema, ValidatedOutput } from "./schema";
import type { SlugFor } from "./slug-registry";
import type {
  ContentPath,
  EmptyObject,
  GetterOptions,
  Slug,
  SupportedFileExtension,
} from "./utils";
import type { SelectedView, ViewArguments, ViewSelection } from "./views";

export type TreeEntryMeta<
  Ext extends SupportedFileExtension = SupportedFileExtension,
> = {
  slug: Slug;
  fileName: `${string}${Ext}`;
  filePath: `${string}${Ext}`;
};

export type StringKeys<Schema extends ObjectSchema> = {
  [K in keyof ValidatedOutput<Schema> &
    string]: ValidatedOutput<Schema>[K] extends string ? K : never;
}[keyof ValidatedOutput<Schema> & string];

export type TreeNode = {
  slug: Slug;
  title: string;
  fileName: string;
  filePath: string;
  children: Array<TreeNode>;
};

export type TreeMeta<
  Schema extends ObjectSchema,
  Ext extends SupportedFileExtension = SupportedFileExtension,
  Title extends StringKeys<Schema> = StringKeys<Schema>,
  Rels extends Relations<Schema> = Relations<Schema>,
> = {
  readonly is: (typeof QinoPrimitives)["tree"];
  readonly instanceId: symbol;
  readonly contentFolder: string;
  readonly loadContentSource: LoadContentSource;
  readonly schema: Schema;
  readonly directory: ContentPath;
  readonly extension: Ext;
  readonly titleField: Title;
  readonly orderFileName: string;
  readonly relations: Rels;
  readonly resolveDepth: ResolveDepths;
  readonly media: AnyMediaConfig;
  readonly markdown: ResolvedMarkdownConfig;
  readonly cloud?: PrimitiveCloudConfig;
  /** The primitive's checked `pages`, when it declares them. */
  readonly pages?: PagesMeta;
  readonly readEntry: (
    slug: Slug,
    dependencies?: DependencyCollector,
  ) => Promise<ResolvedTreeEntry<Schema, Ext, Rels>>;
};

export type Tree<
  Schema extends ObjectSchema,
  Ext extends SupportedFileExtension,
  Title extends StringKeys<Schema>,
  Rels extends Relations<Schema> = object,
  Dir extends ContentPath = ContentPath,
  Views extends object = object,
> = PrimitiveInference<Schema, TreeEntryMeta<Ext>, Rels, Views> & {
  readonly [QinoPrimitiveMarker]: TreeMeta<Schema, Ext, Title, Rels>;
  getTree(): Promise<Array<TreeNode>>;
  getTree(slug: SlugFor<Dir>): Promise<TreeNode>;
  getFlatTree(): Promise<Array<TreeNode>>;
  getEntries<Args extends ViewArguments<Views> = []>(
    ...args: Args
  ): Promise<
    Array<
      SelectedView<
        Schema,
        TreeEntryMeta<Ext>,
        Rels,
        Views,
        ViewSelection<Args[0]>
      >
    >
  >;
  getEntry<Args extends ViewArguments<Views> = []>(
    slug: SlugFor<Dir>,
    ...args: Args
  ): Promise<
    SelectedView<
      Schema,
      TreeEntryMeta<Ext>,
      Rels,
      Views,
      ViewSelection<Args[0]>
    >
  >;
  getAncestorNodes(slug: SlugFor<Dir>): Promise<Array<TreeNode>>;
  getNextNode(slug: SlugFor<Dir>): Promise<TreeNode | null>;
  getPreviousNode(slug: SlugFor<Dir>): Promise<TreeNode | null>;
  /**
   * The index page's Markdown: `# {pages.title}`, then a section per
   * root node, linking the node and its descendants, in tree order, to their
   * Markdown URLs with their descriptions.
   */
  getPageMarkdown(): Promise<string>;
  /**
   * An entry page's Markdown, or `null` when the slug names no node.
   * Takes any string, such as a route param.
   */
  getPageMarkdown(slug: Slug): Promise<string | null>;
  /**
   * The index page's Markdown URL: its URL on `siteUrl`, without a trailing
   * `/`, with `.md` appended, or `/index.md` at the site root.
   */
  getMarkdownUrl(): string;
  /**
   * An entry page's Markdown URL: its URL on `siteUrl`, without a trailing
   * `/`, with `.md` appended.
   */
  getMarkdownUrl(slug: SlugFor<Dir>): string;
};

// An entry as read, before a view resolves its relations.
export type ResolvedTreeEntry<
  Schema extends ObjectSchema,
  Ext extends SupportedFileExtension,
  Rels extends Relations<Schema>,
> = Simplify<
  GeneratedFields<TreeEntryMeta<Ext>> &
    ResolveEntry<Schema, Rels, EmptyObject, UnresolvedMode>
>;

// Check types
export type AnyTreeMeta = {
  readonly is: (typeof QinoPrimitives)["tree"];
  readonly instanceId: symbol;
  readonly contentFolder: string;
  readonly loadContentSource: LoadContentSource;
  readonly schema: ObjectSchema;
  readonly directory: ContentPath;
  readonly extension: SupportedFileExtension;
  readonly titleField: string;
  readonly orderFileName: string;
  readonly relations: Relations<ObjectSchema>;
  readonly resolveDepth: ResolveDepths;
  readonly media: AnyMediaConfig;
  readonly markdown: ResolvedMarkdownConfig;
  readonly cloud?: PrimitiveCloudConfig;
  /** The primitive's checked `pages`, when it declares them. */
  readonly pages?: PagesMeta;
  readonly readEntry: (
    slug: Slug,
    dependencies?: DependencyCollector,
  ) => Promise<
    Record<string, unknown> & { [K in typeof META_FIELD_NAME]: TreeEntryMeta }
  >;
};

export type AnyTree = {
  readonly [QinoPrimitiveMarker]: AnyTreeMeta;
  getTree(): Promise<Array<TreeNode>>;
  getTree(slug: Slug): Promise<TreeNode>;
  getFlatTree(): Promise<Array<TreeNode>>;
  getEntries(
    options?: GetterOptions<undefined>,
  ): Promise<
    Array<
      Record<string, unknown> & { [K in typeof META_FIELD_NAME]: TreeEntryMeta }
    >
  >;
  getEntry(
    slug: Slug,
    options?: GetterOptions<undefined>,
  ): Promise<
    Record<string, unknown> & { [K in typeof META_FIELD_NAME]: TreeEntryMeta }
  >;
  getAncestorNodes(slug: Slug): Promise<Array<TreeNode>>;
  getNextNode(slug: Slug): Promise<TreeNode | null>;
  getPreviousNode(slug: Slug): Promise<TreeNode | null>;
};
