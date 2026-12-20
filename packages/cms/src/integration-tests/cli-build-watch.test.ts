import { type ChildProcess, spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { createLlmsTxtProject } from "./create-llms-txt-project";

const packageRoot = fileURLToPath(new URL("../../", import.meta.url));
const jitiCli = path.join(packageRoot, "node_modules/jiti/lib/jiti-cli.mjs");
const cli = path.join(packageRoot, "src/cli/index.ts");

const config = `{
  contentFolder: "content",
  mediaFolder: "public",
  siteUrl: "https://example.com",
  cli: { build: { llmsTxt: true } },
}`;

let tmp: string;
let child: ChildProcess | undefined;
let output = "";

beforeEach(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), "qino-cli-build-watch-"));
  await createLlmsTxtProject(tmp, { config });
});

afterEach(async () => {
  child?.kill();
  child = undefined;
  output = "";
  await fs.rm(tmp, { recursive: true, force: true });
});

function startWatch() {
  const { CI: _, ...env } = process.env;
  child = spawn(process.execPath, [jitiCli, cli, "build", "--watch"], {
    cwd: tmp,
    env: { ...env, CONSOLA_LEVEL: "3" },
  });
  child.stdout?.on("data", (chunk) => {
    output += chunk;
  });
  child.stderr?.on("data", (chunk) => {
    output += chunk;
  });
}

const waitOptions = { timeout: 20_000, interval: 100 };

function readLlmsTxt() {
  return fs.readFile(path.join(tmp, "public/llms.txt"), "utf8");
}

function writePost(text: string) {
  return fs.writeFile(path.join(tmp, "content/posts/world.md"), text);
}

test("build --watch builds, then builds again after each content change, through a failing one", async () => {
  startWatch();
  await vi.waitFor(() => expect(output).toContain("Watching"), waitOptions);
  expect(await readLlmsTxt()).toContain("[World]");

  await writePost("---\ntitle: Renamed\n---\n");
  await vi.waitFor(
    async () => expect(await readLlmsTxt()).toContain("[Renamed]"),
    waitOptions,
  );

  await writePost("---\ntitle: 42\n---\n");
  await vi.waitFor(() => expect(output).toContain("Error:"), waitOptions);
  expect(child?.exitCode).toBeNull();

  await writePost("---\ntitle: Fixed\n---\n");
  await vi.waitFor(
    async () => expect(await readLlmsTxt()).toContain("[Fixed]"),
    waitOptions,
  );
}, 60_000);

test("build --watch exits with 1 once the content folder is gone", async () => {
  startWatch();
  await vi.waitFor(() => expect(output).toContain("Watching"), waitOptions);
  const exited = new Promise<number | null>((resolve) => {
    child?.on("exit", resolve);
  });

  await fs.rm(path.join(tmp, "content"), { recursive: true });

  expect(await exited).toBe(1);
  expect(output).toContain("Error:");
}, 60_000);

test("build --watch with a missing content folder fails with lint's error", async () => {
  await fs.rm(path.join(tmp, "content"), { recursive: true });
  startWatch();
  const exited = new Promise<number | null>((resolve) => {
    child?.on("exit", resolve);
  });

  expect(await exited).toBe(1);
  expect(output).toContain('Error: "content" is not a directory');
}, 60_000);
