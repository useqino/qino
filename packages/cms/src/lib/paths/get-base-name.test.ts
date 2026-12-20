import nodePath from "node:path";

import { describe, expect, test } from "vitest";

import { POSIX_PATH_SAMPLES } from "../../test-utils/posix-path-samples";
import { getBaseName } from "./get-base-name";

describe("getBaseName", () => {
  test.each(POSIX_PATH_SAMPLES)(
    "matches path.posix.basename for %j",
    (path) => {
      expect(getBaseName(path)).toBe(nodePath.posix.basename(path));
    },
  );
});
