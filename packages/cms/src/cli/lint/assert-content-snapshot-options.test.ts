import { describe, expect, test } from "vitest";

import type { ContentSnapshotLoader } from "../../types/content-snapshot";
import { assertContentSnapshotOptions } from "./assert-content-snapshot-options";

const loader: ContentSnapshotLoader = () =>
  Promise.reject(new Error("Lint never calls the loader."));

describe("assertContentSnapshotOptions", () => {
  test("passes with both options or neither", () => {
    expect(() => assertContentSnapshotOptions({})).not.toThrow();
    expect(() =>
      assertContentSnapshotOptions({
        contentSnapshot: loader,
        cli: { build: { contentSnapshot: true } },
      }),
    ).not.toThrow();
    expect(() =>
      assertContentSnapshotOptions({
        cli: { build: { contentSnapshot: false } },
      }),
    ).not.toThrow();
  });

  test("throws when the loader is set without the build option", () => {
    expect(() =>
      assertContentSnapshotOptions({ contentSnapshot: loader }),
    ).toThrow(
      "initQino reads a content snapshot, but `qino build` doesn't write one. Set `cli: { build: { contentSnapshot: true } }` on initQino.",
    );
    expect(() =>
      assertContentSnapshotOptions({
        contentSnapshot: loader,
        cli: { build: { contentSnapshot: false } },
      }),
    ).toThrow("`qino build` doesn't write one");
  });

  test("throws when the build option is set without the loader", () => {
    expect(() =>
      assertContentSnapshotOptions({
        cli: { build: { contentSnapshot: true } },
      }),
    ).toThrow(
      '`qino build` writes a content snapshot, but initQino doesn\'t read it. Set `contentSnapshot: () => import("./_generated/content-snapshot.js")` on initQino.',
    );
  });
});
