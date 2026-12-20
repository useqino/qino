import { consola } from "consola";

import type { QinoConfig } from "../../runtime/qino/init-qino";

type ContentSnapshotOptions = Pick<QinoConfig, "contentSnapshot" | "cli">;

/**
 * Checks that `qino build` writes the content snapshot `initQino` reads.
 * Without it, the import fails later, with an error that names neither
 * option. A snapshot nothing reads only warns: it's wasted, not broken.
 */
export function checkContentSnapshotOptions({
  contentSnapshot,
  cli,
}: ContentSnapshotOptions) {
  const isWritten = cli?.build?.contentSnapshot == true;

  if (contentSnapshot && !isWritten) {
    throw new Error(
      "initQino reads a content snapshot, but `qino build` doesn't write one. Set `cli: { build: { contentSnapshot: true } }` on initQino.",
    );
  }

  if (!contentSnapshot && isWritten) {
    consola.warn(
      '`qino build` writes a content snapshot, but initQino doesn\'t read it. Set `contentSnapshot: () => import("./_generated/content-snapshot.js")` on initQino to read it.',
    );
  }
}
