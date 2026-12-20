import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, expect, test } from "vitest";

import { findRepositoryRoot } from "./find-repository-root";

let tmp: string;

beforeEach(async () => {
  tmp = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), "qino-repository-root-")),
  );
  await fs.mkdir(path.join(tmp, "repo/apps/web"), { recursive: true });
});

afterEach(async () => {
  await fs.rm(tmp, { recursive: true, force: true });
});

test("finds the closest folder up that holds a .git folder", async () => {
  await fs.mkdir(path.join(tmp, "repo/.git"));

  expect(await findRepositoryRoot(path.join(tmp, "repo/apps/web"))).toBe(
    path.join(tmp, "repo"),
  );
});

test("finds a worktree's or submodule's .git file", async () => {
  await fs.writeFile(path.join(tmp, "repo/apps/.git"), "gitdir: ../.git\n");

  expect(await findRepositoryRoot(path.join(tmp, "repo/apps/web"))).toBe(
    path.join(tmp, "repo/apps"),
  );
});
