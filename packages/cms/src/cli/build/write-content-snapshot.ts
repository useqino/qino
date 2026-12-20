import { consola } from "consola";

import {
  CONTENT_SNAPSHOT_FILE_NAME,
  CONTENT_SNAPSHOT_FORMAT,
  CONTENT_SNAPSHOT_TYPES_FILE_NAME,
  QinoPrimitiveMarker,
} from "../../data/globals";
import { loadFilesystemSource } from "../../lib/content-source/load-filesystem-source";
import { toSnapshotKey } from "../../lib/content-source/to-snapshot-key";
import { getImageManifestPath } from "../../lib/media/get-image-manifest-path";
import { joinPath } from "../../lib/paths/join-path";
import { formatSize } from "../../lib/units/format-size";
import type { QinoContext } from "../../runtime/qino/init-qino";
import { isWalkedFolder } from "../../runtime/trees/is-walked-folder";
import type { AnyCollection } from "../../types/collection";
import type {
  ContentSnapshot,
  SnapshotFile,
} from "../../types/content-snapshot";
import type { FolderEntry } from "../../types/content-source";
import type { AnyItem } from "../../types/item";
import type { AnyTree } from "../../types/tree";
import type { SupportedFileExtension } from "../../types/utils";
import { compareCodeUnits } from "./compare-code-units";
import { getGeneratedFilePath } from "./get-generated-file-path";
import { getRepositoryPath } from "./get-repository-path";
import { hashText } from "./hash-text";
import { BANNER } from "./render-generated-types";
import { writeGeneratedFile } from "./write-generated-file";

type WriteContentSnapshotParams = {
  context: QinoContext;
  collections: Array<AnyCollection>;
  items: Array<AnyItem>;
  trees: Array<AnyTree>;
};

type TreeFiles = {
  extension: SupportedFileExtension;
  orderFileName: string;
};

const TYPES = [
  BANNER,
  'import type { ContentSnapshotLoader } from "@qino/cms";',
  "",
  'declare const contentSnapshot: Awaited<ReturnType<ContentSnapshotLoader>>["default"];',
  "export default contentSnapshot;",
  "",
].join("\n");

/**
 * Writes the content snapshot: the files the primitives read, read through
 * the same source the runtime reads files with, so both see the same set.
 */
export async function writeContentSnapshot({
  context,
  collections,
  items,
  trees,
}: WriteContentSnapshotParams) {
  const { contentFolder } = context;
  const source = await loadFilesystemSource();
  const folders = new Map<string, Array<FolderEntry>>();
  const files = new Map<string, SnapshotFile>();

  for (const collection of collections) {
    const { directory, extension } = collection[QinoPrimitiveMarker];
    const folder = joinPath(contentFolder, directory);
    const names = await source.listFiles(folder, extension);
    // Lint keeps collection folders apart, so each folder is listed once.
    folders.set(
      toKey(folder),
      names.map((name) => ({ name, kind: "file" })),
    );
    for (const name of names) await addFile(joinPath(folder, name));
  }

  for (const tree of trees) {
    const { directory, extension, orderFileName } = tree[QinoPrimitiveMarker];
    await addTreeFolder(joinPath(contentFolder, directory), {
      extension,
      orderFileName,
    });
  }

  for (const item of items) {
    const filePath = joinPath(contentFolder, item[QinoPrimitiveMarker].file);
    // A missing item file stays missing in the snapshot, as on disk.
    if (await source.isFile(filePath)) await addFile(filePath);
  }

  // Image fields read the image manifest, which `build` has just written:
  // a snapshot holds no image files.
  const manifestPath = getImageManifestPath(contentFolder);
  if (await source.isFile(manifestPath)) await addFile(manifestPath);

  const snapshot = {
    qinoContentSnapshot: CONTENT_SNAPSHOT_FORMAT,
    contentFolder: await getRepositoryPath(contentFolder),
    folders: Object.fromEntries(
      [...folders]
        .sort(([a], [b]) => compareCodeUnits(a, b))
        .map(([key, entries]) => [
          key,
          entries.sort((a, b) => compareCodeUnits(a.name, b.name)),
        ]),
    ),
    files: Object.fromEntries(
      [...files].sort(([a], [b]) => compareCodeUnits(a, b)),
    ),
  } satisfies ContentSnapshot;

  // Parsed from a string, not written as an object literal, where a
  // `__proto__` key would set the prototype instead of a listing.
  const json = JSON.stringify(JSON.stringify(snapshot));
  const code = `${BANNER}\nexport default JSON.parse(${json});\n`;
  await writeGeneratedFile(
    getGeneratedFilePath(CONTENT_SNAPSHOT_FILE_NAME),
    code,
  );
  await writeGeneratedFile(
    getGeneratedFilePath(CONTENT_SNAPSHOT_TYPES_FILE_NAME),
    TYPES,
  );
  const size = formatSize(new TextEncoder().encode(code).byteLength);
  consola.success(
    `content snapshot written: ${files.size} files, ${size}, in qino/_generated/${CONTENT_SNAPSHOT_FILE_NAME}`,
  );

  // What a tree's walk reads: each folder's listing, its files with the
  // extension, its order file, and the subfolders it walks into.
  async function addTreeFolder(folder: string, tree: TreeFiles) {
    const entries = await source.readFolder(folder);
    folders.set(toKey(folder), entries);
    for (const { name, kind } of entries) {
      const path = joinPath(folder, name);
      if (kind == "folder") {
        if (isWalkedFolder(name)) await addTreeFolder(path, tree);
      } else if (name == tree.orderFileName || name.endsWith(tree.extension)) {
        await addFile(path);
      }
    }
  }

  async function addFile(filePath: string) {
    const text = await source.readText(filePath);
    files.set(toKey(filePath), { text, hash: hashText(text) });
  }

  function toKey(filePath: string) {
    const key = toSnapshotKey(contentFolder, filePath);
    if (key == undefined) {
      throw new Error(
        `"${filePath}" is outside the content folder, so the content snapshot can't hold it.`,
      );
    }
    return key;
  }
}
