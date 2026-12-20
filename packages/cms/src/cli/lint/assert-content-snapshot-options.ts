import type { QinoConfig } from "../../runtime/qino/init-qino";

type ContentSnapshotOptions = Pick<QinoConfig, "contentSnapshot" | "cli">;

/**
 * Checks that `initQino` reads a content snapshot exactly when `qino build`
 * writes one: either line alone fails later, with an error that names neither.
 */
export function assertContentSnapshotOptions({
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
    throw new Error(
      '`qino build` writes a content snapshot, but initQino doesn\'t read it. Set `contentSnapshot: () => import("./_generated/content-snapshot.js")` on initQino.',
    );
  }
}
