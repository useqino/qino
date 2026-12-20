import nodePath from "node:path";

import { describe, expect, test } from "vitest";

import { POSIX_PATH_SAMPLES } from "../../test-utils/posix-path-samples";
import { getExtension } from "./get-extension";

describe("getExtension", () => {
  test.each(POSIX_PATH_SAMPLES)("matches path.posix.extname for %j", (path) => {
    expect(getExtension(path)).toBe(nodePath.posix.extname(path));
  });
});
