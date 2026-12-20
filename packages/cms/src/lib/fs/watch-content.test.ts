import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { WATCH_DEBOUNCE_MS } from "../../data/globals";
import { watchContent } from "./watch-content";

let tmp: string;
let watcher: ReturnType<typeof watchContent> | undefined;

beforeEach(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), "qino-watch-content-"));
  await fs.mkdir(path.join(tmp, "posts"));
});

afterEach(async () => {
  watcher?.close();
  watcher = undefined;
  await fs.rm(tmp, { recursive: true, force: true });
});

const settle = () =>
  new Promise((resolve) => setTimeout(resolve, WATCH_DEBOUNCE_MS * 4));

const onError = vi.fn();

test("runs at start, then once after a burst of changes settles", async () => {
  const onChange = vi.fn(async () => {});
  watcher = watchContent({ contentFolder: tmp, onChange, onError });
  await watcher.firstRun;
  expect(onChange).toHaveBeenCalledTimes(1);

  await fs.writeFile(path.join(tmp, "posts/a.md"), "a");
  await fs.writeFile(path.join(tmp, "posts/b.md"), "b");
  await fs.writeFile(path.join(tmp, "posts/a.md"), "a2");

  await vi.waitFor(() => expect(onChange).toHaveBeenCalledTimes(2));
  await settle();
  expect(onChange).toHaveBeenCalledTimes(2);
});

test("skips changes under a dot-folder, such as the image manifest's", async () => {
  await fs.mkdir(path.join(tmp, ".qino"));
  const onChange = vi.fn(async () => {});
  watcher = watchContent({ contentFolder: tmp, onChange, onError });
  await watcher.firstRun;

  await fs.writeFile(path.join(tmp, ".qino/images.json"), "{}");
  await fs.writeFile(path.join(tmp, ".draft.md"), "x");
  await settle();

  expect(onChange).toHaveBeenCalledTimes(1);
});

test("runs again once a run ends when content changed during it, never two at once, the first run included", async () => {
  let active = 0;
  let maxActive = 0;
  let release: () => void = () => {};
  const onChange = vi.fn(async () => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    if (onChange.mock.calls.length == 1) {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
    }
    active -= 1;
  });
  watcher = watchContent({ contentFolder: tmp, onChange, onError });

  // The first run is still in progress when this change lands.
  await fs.writeFile(path.join(tmp, "posts/b.md"), "b");
  await settle();
  expect(onChange).toHaveBeenCalledTimes(1);

  release();
  await vi.waitFor(() => expect(onChange).toHaveBeenCalledTimes(2));
  expect(maxActive).toBe(1);
});

test("reports a failed run and keeps watching", async () => {
  const failure = new Error("check failed");
  const onChange = vi
    .fn(async () => {})
    .mockRejectedValueOnce(failure)
    .mockRejectedValueOnce(failure);
  const reported = vi.fn();
  watcher = watchContent({ contentFolder: tmp, onChange, onError: reported });
  await watcher.firstRun;
  expect(reported).toHaveBeenCalledWith(failure);

  await fs.writeFile(path.join(tmp, "posts/a.md"), "a");
  await vi.waitFor(() => expect(reported).toHaveBeenCalledTimes(2));
  await fs.writeFile(path.join(tmp, "posts/a.md"), "a2");
  await vi.waitFor(() => expect(onChange).toHaveBeenCalledTimes(3));
  await settle();
  expect(reported).toHaveBeenCalledTimes(2);
});
