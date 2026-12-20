import nodePath from "node:path";

import { describe, expect, test } from "vitest";

import { POSIX_PATH_SAMPLES } from "../../test-utils/posix-path-samples";
import { normalizePath } from "./normalize-path";

describe("normalizePath", () => {
  test.each(POSIX_PATH_SAMPLES)(
    "matches path.posix.normalize for %j",
    (path) => {
      expect(normalizePath(path)).toBe(nodePath.posix.normalize(path));
    },
  );
});
