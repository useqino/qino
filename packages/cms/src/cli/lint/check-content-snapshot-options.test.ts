import { consola } from "consola";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { ContentSnapshotLoader } from "../../types/content-snapshot";
import { checkContentSnapshotOptions } from "./check-content-snapshot-options";

const loader: ContentSnapshotLoader = () =>
  Promise.reject(new Error("Lint never calls the loader."));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("checkContentSnapshotOptions", () => {
  test("passes quietly with both options or neither", () => {
    const warn = vi.spyOn(consola, "warn").mockImplementation(() => {});

    checkContentSnapshotOptions({});
    checkContentSnapshotOptions({
      contentSnapshot: loader,
      cli: { build: { contentSnapshot: true } },
    });
    checkContentSnapshotOptions({ cli: { build: { contentSnapshot: false } } });

    expect(warn).not.toHaveBeenCalled();
  });

  test("throws when the loader is set without the build option", () => {
    expect(() =>
      checkContentSnapshotOptions({ contentSnapshot: loader }),
    ).toThrow(
      "initQino reads a content snapshot, but `qino build` doesn't write one. Set `cli: { build: { contentSnapshot: true } }` on initQino.",
    );
    expect(() =>
      checkContentSnapshotOptions({
        contentSnapshot: loader,
        cli: { build: { contentSnapshot: false } },
      }),
    ).toThrow("`qino build` doesn't write one");
  });

  test("warns when the build option is set without the loader", () => {
    const warn = vi.spyOn(consola, "warn").mockImplementation(() => {});

    checkContentSnapshotOptions({ cli: { build: { contentSnapshot: true } } });

    expect(warn).toHaveBeenCalledWith(
      '`qino build` writes a content snapshot, but initQino doesn\'t read it. Set `contentSnapshot: () => import("./_generated/content-snapshot.js")` on initQino to read it.',
    );
  });
});
