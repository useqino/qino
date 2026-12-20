import fs from "node:fs";

import { WATCH_DEBOUNCE_MS } from "../../data/globals";

type WatchContentParams = {
  contentFolder: string;
  /** Runs at start, then after changes settle, never while a run is in progress. */
  onChange: () => Promise<void>;
  /** Reports a failed run, after which watching continues. */
  onError: (error: unknown) => void;
};

/**
 * Runs `onChange`, then again each time changes to the content folder settle.
 * Watching starts first, so a change during the first run counts too. A change
 * during a run calls it again once that run ends. Changes under a dot-folder
 * or to a dotfile are skipped: `qino build` writes the image manifest into
 * `.qino`, and the primitives skip them too.
 */
export function watchContent({
  contentFolder,
  onChange,
  onError,
}: WatchContentParams) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let pending = false;

  const watcher = fs.watch(
    contentFolder,
    { recursive: true },
    (_event, fileName) => {
      const segments = fileName?.split(/[\\/]/) ?? [];
      if (segments.some((segment) => segment.startsWith("."))) return;
      clearTimeout(timer);
      timer = setTimeout(run, WATCH_DEBOUNCE_MS);
    },
  );
  const firstRun = run();

  return { firstRun, close };

  async function run() {
    if (running) {
      pending = true;
      return;
    }
    running = true;
    try {
      await onChange();
    } catch (error) {
      onError(error);
    } finally {
      running = false;
      if (pending) {
        pending = false;
        void run();
      }
    }
  }

  function close() {
    clearTimeout(timer);
    watcher.close();
  }
}
