import {
  META_FIELD_NAME,
  QinoPrimitiveMarker,
  QinoPrimitives,
} from "../../data/globals";
import { unwrapSettled } from "../../lib/async/unwrap-settled";
import type { DependencyCollector } from "../../lib/cache/create-dependency-collector";
import { createFileCache } from "../../lib/cache/create-file-cache";
import { createInFlightCache } from "../../lib/cache/create-in-flight-cache";
import { createListingCache } from "../../lib/cache/create-listing-cache";
import { assertCloudEnabled } from "../../lib/cloud/assert-cloud-enabled";
import { resolveMarkdownConfig } from "../../lib/markdown/resolve-markdown-config";
import { assertMediaConfig } from "../../lib/media/assert-media-config";
import { resolveEntryMedia } from "../../lib/media/resolve-entry-media";
import { buildEntryMeta } from "../../lib/meta/build-entry-meta";
import { getEntrySlug } from "../../lib/meta/get-entry-slug";
import { buildIndexPageMarkdown } from "../../lib/page-markdown/build-index-page-markdown";
import { buildPageMarkdown } from "../../lib/page-markdown/build-page-markdown";
import { toListingLink } from "../../lib/page-markdown/to-listing-link";
import { requirePages } from "../../lib/pages/require-pages";
import { resolvePages } from "../../lib/pages/resolve-pages";
import { toPagesMarkdownUrl } from "../../lib/pages/to-pages-markdown-url";
import { toPagesUrl } from "../../lib/pages/to-pages-url";
import { assertPageOptions } from "../../lib/pagination/assert-page-options";
import { copyPage } from "../../lib/pagination/copy-page";
import { paginate } from "../../lib/pagination/paginate";
import { parseFile } from "../../lib/parse/parse-file";
import { assertContentPath } from "../../lib/paths/assert-content-path";
import { joinPath } from "../../lib/paths/join-path";
import { removeExtension } from "../../lib/paths/remove-extension";
import { addEntryStats } from "../../lib/stats/add-entry-stats";
import { addEntryToc } from "../../lib/toc/add-entry-toc";
import { validate } from "../../lib/validate/validate";
import { applyView } from "../../lib/views/apply-view";
import { assertNoRootViewSettings } from "../../lib/views/assert-no-root-view-settings";
import { buildViews } from "../../lib/views/build-views";
import { selectView } from "../../lib/views/select-view";
import type {
  CollectionCloudConfig,
  DisplayEntryAsConfig,
  SaveEntryAsConfig,
} from "../../types/cloud";
import type {
  Collection,
  CollectionEntryMeta,
  PaginatedEntries,
  ResolvedCollectionView,
} from "../../types/collection";
import type {
  CollectionViewDefinition,
  CollectionViewFactory,
} from "../../types/collection-views";
import type {
  CheckMarkdownConfig,
  MarkdownConfig,
} from "../../types/markdown-config";
import type { MarkdownTocFlag } from "../../types/markdown-toc";
import type {
  CheckMediaKeys,
  MediaConfig,
  TaggedRelations,
} from "../../types/media";
import type { PageMarkdownConfig } from "../../types/page-markdown";
import type { PagesConfig } from "../../types/pages";
import type { Relations } from "../../types/relations";
import type { NoReservedSchemaFields } from "../../types/reserved-schema-fields";
import type { ObjectSchema } from "../../types/schema";
import type { SlugFor } from "../../types/slug-registry";
import type {
  ContentPath,
  EmptyObject,
  NoLeadingSlash,
  PageOptions,
  Slug,
  SupportedFileExtension,
} from "../../types/utils";
import type {
  ConfiguredViews,
  RootViewSettings,
  SelectedView,
  ViewArguments,
  ViewNames,
  ViewSelection,
  ViewsConfig,
} from "../../types/views";
import type { QinoContext } from "../qino/init-qino";

export type DefineCollectionParams<
  Schema extends ObjectSchema,
  Ext extends SupportedFileExtension,
  Rels extends Relations<Schema> = object,
  Dir extends ContentPath = ContentPath,
  Views extends object = object,
  SaveEntryAs extends string = never,
  DisplayEntryAs extends string = never,
  Media extends MediaConfig<Schema> = EmptyObject,
  Stats extends boolean = false,
  Toc extends MarkdownTocFlag = false,
> = {
  directory: Dir & NoInfer<NoLeadingSlash<Dir>>;
  schema: Schema & NoInfer<NoReservedSchemaFields<Schema, Ext>>;
  extension: Ext;
  // The `NoInfer` half types `parse` callbacks: an object holding one is
  // inferred last, so without it the callback would see the default.
  relations?: Rels & NoInfer<Relations<Schema>>;
  /** Media fields, keyed by path. Image fields are read as `QinoImage`. */
  media?: Media & NoInfer<MediaConfig<Schema> & CheckMediaKeys<Media, Schema>>;
  /** Configures the Markdown body: `_stats`, `_toc`, and the files it embeds. */
  markdown?: MarkdownConfig<Stats, Toc> & NoInfer<CheckMarkdownConfig<Ext>>;
  views?: ViewsConfig<
    Views,
    CollectionViewFactory<
      Schema,
      CollectionEntryMeta<Ext>,
      TaggedRelations<Rels, Media, Stats, Toc>
    >,
    CollectionViewDefinition
  >;
  cloud?: NoInfer<CollectionCloudConfig<Schema>> &
    SaveEntryAsConfig<SaveEntryAs, Schema> &
    DisplayEntryAsConfig<DisplayEntryAs, Schema>;
  /**
   * Where the index page and entry pages live, for page Markdown and links,
   * and how MDX components read in the pages' Markdown.
   */
  pages?: PagesConfig &
    NoInfer<
      PageMarkdownConfig<
        ResolvedCollectionView<
          Schema,
          Ext,
          TaggedRelations<Rels, Media, Stats, Toc>
        >,
        Ext
      >
    >;
} & RootViewSettings;

export function defineCollection<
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
  ctx: QinoContext,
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
) {
  type TaggedRels = TaggedRelations<Rels, Media, Stats, Toc>;
  const { directory, schema, extension, relations, media = {}, cloud } = params;
  assertContentPath(directory, "directory");
  const owner = `Collection "${directory}"`;
  const resolvedPages = resolvePages({
    pages: params.pages,
    siteUrl: ctx.siteUrl,
    owner,
  });
  assertCloudEnabled(ctx, cloud, directory);
  const collectionRelations = (relations ?? {}) as TaggedRels;
  assertMediaConfig({
    media,
    relations: collectionRelations,
    primitiveId: directory,
  });
  const markdown = resolveMarkdownConfig({
    markdown: params.markdown,
    extension,
    primitiveId: directory,
  });
  assertNoRootViewSettings(params);
  const views = buildViews(params.views, "collection", collectionRelations);
  const defaultResolveDepth = views?.default.resolveDepth ?? {};
  const collectionDirectory = joinPath(ctx.contentFolder, directory);
  // Per collection: two collections over one directory can parse it apart.
  const fileCache = createFileCache(ctx.loadContentSource);
  // Concurrent reads of one view, such as the pages a build renders at once,
  // share one listing instead of each resolving and sorting every entry.
  const listings = createInFlightCache();
  const listingCache = createListingCache({
    getAllSlugs,
    readEntry,
    relations: collectionRelations,
    instanceId: ctx.instanceId,
    incremental: ctx.incrementalEntries ?? false,
    loadContentSource: ctx.loadContentSource,
  });

  const collection = {
    [QinoPrimitiveMarker]: {
      is: QinoPrimitives.collection,
      instanceId: ctx.instanceId,
      contentFolder: ctx.contentFolder,
      loadContentSource: ctx.loadContentSource,
      schema,
      directory,
      extension,
      relations: collectionRelations,
      resolveDepth: defaultResolveDepth,
      media,
      markdown,
      cloud,
      ...(resolvedPages && {
        pages: {
          ...resolvedPages,
          owner,
          getListingSections,
          getSectionLlmsTxt: () => readIndexPageMarkdown(),
          getLlmsFullDocuments,
        },
      }),
      readEntries,
      readEntry,
    },
    getEntries,
    getPaginatedEntries,
    getAllSlugs,
    getEntry,
    getPageMarkdown,
    getMarkdownUrl,
  } as const satisfies Collection<
    S,
    Ext,
    TaggedRels,
    Dir,
    ConfiguredViews<Views>
  >;

  return collection;

  async function getAllSlugs() {
    const source = await ctx.loadContentSource();
    const paths = await source.listFiles(collectionDirectory, extension);
    // Frees removed and renamed files, which no read would ask for again.
    fileCache.retain(paths.map((path) => joinPath(collectionDirectory, path)));

    return paths.map((path) => removeExtension(path) as SlugFor<Dir>).sort();
  }

  async function readEntry(slug: Slug, dependencies?: DependencyCollector) {
    const meta = buildEntryMeta({
      directory: collectionDirectory,
      relativePath: `${slug}${extension}`,
      extension,
    });
    const entry = await fileCache.read(
      meta.filePath,
      (data) => parseEntry(meta, data),
      dependencies,
    );
    // Images are read per call: an edited image keeps its entry's cache key.
    // The copy keeps top-level writes to a returned entry out of the cache.
    return (await resolveEntryMedia({
      entry: { ...entry },
      media,
      mediaFolder: ctx.mediaFolder,
      contentFolder: ctx.contentFolder,
      filePath: meta.filePath,
      loadContentSource: ctx.loadContentSource,
      dependencies,
    })) as ResolvedCollectionView<S, Ext, TaggedRels>;
  }

  // Everything here depends on the file alone, so it's cached by file.
  async function parseEntry(meta: CollectionEntryMeta<Ext>, data: string) {
    const entry = {
      ...parseFile({
        schema,
        data,
        filePath: meta.filePath,
        validatorFn: validate,
      }),
      [META_FIELD_NAME]: meta,
    };
    return addEntryToc({
      entry: await addEntryStats({ entry, markdownStats: markdown.stats }),
      markdownToc: markdown.toc,
      extension,
    });
  }

  // In slug order, through the schema, without views: what `qino check` reads.
  async function readEntries() {
    const slugs = await getAllSlugs();
    return Promise.all(slugs.map((slug) => readEntry(slug)));
  }

  // Keyed by name: without views, selectView returns a new default each call.
  async function listEntries(viewName: string, view: CollectionViewDefinition) {
    return listings.run(viewName, () => listingCache.list(viewName, view));
  }

  async function getEntries<
    Args extends ViewArguments<ConfiguredViews<Views>> = [],
  >(...[options]: Args) {
    const view = selectView(views, options) as CollectionViewDefinition;
    const entries = await listEntries(options?.view ?? "default", view);
    // Concurrent calls share one listing. Copies keep one caller's top-level
    // writes, and its in-place sorts, out of the others' entries.
    return entries.map((entry) => ({ ...entry })) as Array<
      SelectedView<
        S,
        CollectionEntryMeta<Ext>,
        TaggedRels,
        ConfiguredViews<Views>,
        ViewSelection<Args[0]>
      >
    >;
  }

  async function getPaginatedEntries<
    Options extends PageOptions<ViewNames<ConfiguredViews<Views>> | undefined>,
  >(page: number, options: Options) {
    const view = selectView(views, options) as CollectionViewDefinition;
    const viewName = options?.view ?? "default";
    const pageOptions = {
      page,
      // A JavaScript caller can omit options; the check names the missing value.
      perPage: options?.perPage,
      owner: `Collection "${directory}" (view "${viewName}")`,
    };
    // Before any read: a bad argument costs nothing and no content error hides
    // it. The upper bound needs the filtered total, so paginate checks it.
    assertPageOptions(pageOptions);

    // Without filter or sort, the page is known from slugs alone, so only its
    // files are read.
    const result =
      view.filter || view.sort
        ? copyPage(paginate(await listEntries(viewName, view), pageOptions))
        : await readPage(paginate(await getAllSlugs(), pageOptions), view);

    return result as PaginatedEntries<
      SelectedView<
        S,
        CollectionEntryMeta<Ext>,
        TaggedRels,
        ConfiguredViews<Views>,
        ViewSelection<Options>
      >
    >;
  }

  async function readPage(
    slugPage: PaginatedEntries<Slug>,
    view: CollectionViewDefinition,
  ) {
    // Every read settles before any relation resolves, as in a full listing.
    const entries = unwrapSettled(
      await Promise.allSettled(slugPage.entries.map((slug) => readEntry(slug))),
    );
    // A view without filter or sort: the page only needs its view applied.
    return {
      ...slugPage,
      entries: await applyView(
        entries,
        view,
        collectionRelations,
        ctx.instanceId,
      ),
    };
  }

  // An entry through a view, as read before it, and whether the view's filter
  // excludes it.
  async function readInView(
    slug: Slug,
    options: ViewArguments<ConfiguredViews<Views>>[0],
  ) {
    const view = selectView(views, options) as CollectionViewDefinition;
    const entryAsRead = await readEntry(slug);
    const [entry] = await applyView(
      [entryAsRead],
      view,
      collectionRelations,
      ctx.instanceId,
    );
    return {
      entry,
      entryAsRead,
      isExcluded: view.filter != null && !view.filter(entry as never),
    };
  }

  async function getEntry<
    Args extends ViewArguments<ConfiguredViews<Views>> = [],
  >(slug: Slug, ...[options]: Args) {
    const { entry, isExcluded } = await readInView(slug, options);
    if (isExcluded) {
      throw new Error(
        `Entry "${slug}" in collection "${directory}" is excluded by view "${options?.view ?? "default"}".`,
      );
    }
    return entry as SelectedView<
      S,
      CollectionEntryMeta<Ext>,
      TaggedRels,
      ConfiguredViews<Views>,
      ViewSelection<Args[0]>
    >;
  }

  async function getPageMarkdown(): Promise<string>;
  async function getPageMarkdown<
    Args extends ViewArguments<ConfiguredViews<Views>> = [],
  >(slug: Slug, ...args: Args): Promise<string | null>;
  async function getPageMarkdown(
    slug?: Slug,
    ...[options]: ViewArguments<ConfiguredViews<Views>>
  ) {
    const pages = requirePages(resolvedPages, { owner, option: "pages" });
    // Only a missing slug means the index page: `""` is a slug no entry has.
    if (typeof slug == "undefined") {
      return readIndexPageMarkdown(toPagesUrl(pages));
    }

    // Only a listed slug reads a file: a route param can't reach past the
    // collection with `..`.
    if (!(await getAllSlugs()).includes(slug as SlugFor<Dir>)) return null;

    const { entry, entryAsRead, isExcluded } = await readInView(slug, options);
    if (isExcluded) return null;

    return buildEntryPageMarkdown(entry, entryAsRead, toPagesUrl(pages, slug));
  }

  // `llms-full.txt`'s documents: the index page's entries, in its order,
  // without frontmatter blocks.
  async function getLlmsFullDocuments() {
    const entries = await getEntries();
    return Promise.all(
      entries.map(async (entry) =>
        buildEntryPageMarkdown(entry, await readEntry(getEntrySlug(entry))),
      ),
    );
  }

  // An entry page's: the heading from the entry through its view, and the
  // entry as read for the components. A `canonical` adds the frontmatter
  // block.
  function buildEntryPageMarkdown(
    entry: unknown,
    entryAsRead: ResolvedCollectionView<S, Ext, TaggedRels>,
    canonical?: string,
  ) {
    const { siteUrl } = requirePages(resolvedPages, { owner, option: "pages" });
    return buildPageMarkdown({
      entry: entry as Record<string, unknown>,
      fallbackTitle: getEntrySlug(entryAsRead),
      extension,
      origin: siteUrl,
      replacement: {
        components: params.pages?.markdownComponents,
        entry: entryAsRead,
      },
      canonical,
    });
  }

  // The index page's links, in default-view order.
  async function listLinks() {
    const entries = await getEntries();
    return entries.map((entry) => {
      const entrySlug = getEntrySlug(entry);
      return toListingLink({
        entry,
        fallbackTitle: entrySlug,
        url: getMarkdownUrl(entrySlug as SlugFor<Dir>),
      });
    });
  }

  // The index page's. A `canonical` adds the frontmatter block, which its
  // section llms.txt leaves out.
  async function readIndexPageMarkdown(canonical?: string) {
    const { title } = requirePages(resolvedPages, { owner, option: "pages" });
    return buildIndexPageMarkdown({
      title,
      links: await listLinks(),
      canonical,
    });
  }

  // `llms.txt`'s section: the index page's links under its title, or none.
  async function getListingSections() {
    const { title } = requirePages(resolvedPages, { owner, option: "pages" });
    const links = await listLinks();
    return links.length > 0 ? [{ title, links }] : [];
  }

  function getMarkdownUrl(slug?: SlugFor<Dir>) {
    const pages = requirePages(resolvedPages, { owner, option: "pages" });
    return toPagesMarkdownUrl(pages, slug);
  }
}
