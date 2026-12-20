import { consola } from "consola";

import {
  CONTENT_SNAPSHOT_FILE_NAME,
  CONTENT_SNAPSHOT_FORMAT,
  CONTENT_SNAPSHOT_TYPES_FILE_NAME,
  QinoPrimitiveMarker,
} from "../../data/globals";
import { loadFilesystemSource } from "../../lib/content-source/load-filesystem-source";
import { toSnapshotKey } from "../../lib/content-source/to-snapshot-key";
import { joinPath } from "../../lib/paths/join-path";
import { formatSize } from "../../lib/units/format-size";
import type { QinoContext } from "../../runtime/qino/init-qino";
import type { AnyCollection } from "../../types/collection";
import type {
  ContentSnapshotData,
  SnapshotFile,
} from "../../types/content-snapshot";
import type { FolderEntry } from "../../types/content-source";
import { compareCodeUnits } from "./compare-code-units";
import { getGeneratedFilePath } from "./get-generated-file-path";
import { getRepositoryPath } from "./get-repository-path";
import { hashText } from "./hash-text";
import { BANNER } from "./render-generated-types";
import { writeGeneratedFile } from "./write-generated-file";

type WriteContentSnapshotParams = {
  context: QinoContext;
  collections: Array<AnyCollection>;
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
}: WriteContentSnapshotParams) {
  const { contentFolder } = context;
  const source = await loadFilesystemSource();
  const folders = new Map<string, Array<FolderEntry>>();
  const files = new Map<string, SnapshotFile>();

  for (const collection of collections) {
    const { directory, extension } = collection[QinoPrimitiveMarker];
    const folder = joinPath(contentFolder, directory);
    const names = await source.listFiles(folder, extension);
    addEntries(
      toKey(folder),
      names.map((name) => ({ name, kind: "file" })),
    );
    for (const name of names) {
      const filePath = joinPath(folder, name);
      const text = await source.readText(filePath);
      files.set(toKey(filePath), { text, hash: hashText(text) });
    }
  }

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
  } satisfies ContentSnapshotData;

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

  function toKey(filePath: string) {
    const key = toSnapshotKey(contentFolder, filePath);
    if (key == undefined) {
      throw new Error(
        `"${filePath}" is outside the content folder, so the content snapshot can't hold it.`,
      );
    }
    return key;
  }

  function addEntries(folder: string, entries: Array<FolderEntry>) {
    const listed = folders.get(folder) ?? [];
    for (const entry of entries) {
      if (!listed.some(({ name }) => name == entry.name)) listed.push(entry);
    }
    folders.set(folder, listed);
  }
}
