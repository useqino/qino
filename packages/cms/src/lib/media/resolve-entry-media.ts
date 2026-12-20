import { isLocalMediaUrl } from "@qino/tooling/media";
import { parsePath } from "@qino/tooling/relations";

import type { ContentSource } from "../../types/content-source";
import type { AnyMediaConfig } from "../../types/media";
import type { DependencyCollector } from "../cache/create-dependency-collector";
import { applyParse } from "../parse/apply-parse";
import { walkAndSet } from "../relations/walk-and-set";
import { isImageMediaType } from "./is-image-media-type";
import { parseSize } from "./parse-size";
import { readImage } from "./read-image";

type ResolveEntryMediaParams<Entry> = {
  entry: Entry;
  media: AnyMediaConfig;
  mediaFolder: string;
  /** Where the image manifest is read from, for images missing from `mediaFolder`. */
  contentFolder: string;
  filePath: string;
  /** Where image files and the image manifest are read from. */
  loadContentSource: () => Promise<ContentSource>;
  /** Records each image file read, with the observation it was checked against. */
  dependencies?: DependencyCollector;
};

/**
 * Replaces the URL of each image field with its `QinoImage`: dimensions and a
 * blur placeholder, read from `mediaFolder`, or from the image manifest when
 * the file isn't there. Fails when the file isn't of the field's `accepted`
 * type or is over its `maxSize`. Other media fields stay strings. A field's
 * `parse` runs first, and its URL replaces the raw value.
 */
export async function resolveEntryMedia<Entry>({
  entry,
  media,
  mediaFolder,
  contentFolder,
  filePath,
  loadContentSource,
  dependencies,
}: ResolveEntryMediaParams<Entry>) {
  let value: unknown = entry;

  for (const [path, config] of Object.entries(media)) {
    if (config == undefined) continue;

    const { accepted, maxSize, parse } = config;
    const segments = parsePath(path);
    const parseLeaf = (leaf: string) =>
      applyParse({
        value: leaf,
        parse,
        ctx: { sourceFilePath: filePath, fieldPath: path, mediaFolder },
        owner: `${filePath}: media "${path}"`,
      });

    if (!isImageMediaType(accepted)) {
      if (parse) {
        value = await walkAndSet({
          value,
          segments,
          setLeaf: async (leaf) =>
            typeof leaf == "string" ? parseLeaf(leaf) : leaf,
        });
      }
      continue;
    }

    const maxBytes = parseSize(maxSize);
    if (maxBytes == undefined) {
      throw new Error(
        `${filePath}: media "${path}" has maxSize ${JSON.stringify(maxSize)}. Use 50–950KB in steps of 50, or 1–100MB.`,
      );
    }

    value = await walkAndSet({
      value,
      segments,
      async setLeaf(leaf) {
        if (leaf == null) return leaf;

        const url = typeof leaf == "string" ? parseLeaf(leaf) : leaf;
        const parsedFrom =
          url == leaf ? "" : ` (parsed from ${JSON.stringify(leaf)})`;
        const prefix = `${filePath}: media "${path}"${parsedFrom}`;
        if (typeof url != "string" || !isLocalMediaUrl(url)) {
          throw new Error(
            `${prefix} must be a URL in mediaFolder, starting with "/". Got ${JSON.stringify(url)}.`,
          );
        }

        try {
          return await readImage({
            source: await loadContentSource(),
            url,
            rule: { accepted, maxSize: maxBytes },
            mediaFolder,
            contentFolder,
            dependencies,
          });
        } catch (cause) {
          const message =
            cause instanceof Error ? cause.message : String(cause);
          throw new Error(`${prefix}: ${message}`, { cause });
        }
      },
    });
  }

  return value as Entry;
}
