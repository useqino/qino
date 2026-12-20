import fs from "node:fs/promises";

import type { SizedObservation } from "../../types/content-source";
import { observeFile } from "../cache/observe-file";

/** Observes a file on disk with one stat. Rejects as the stat does. */
export async function observeSize(filePath: string) {
  const observedAt = Date.now();
  const stats = await fs.stat(filePath, { bigint: true });
  return {
    size: Number(stats.size),
    observation: observeFile(stats, observedAt),
  } satisfies SizedObservation;
}
