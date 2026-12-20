import { expect, test } from "vitest";

import { findNodeReferences } from "./find-node-references";

test.each([
  ["process.env.NODE_ENV", ["process"]],
  ["const bytes = Buffer.from(text);", ["Buffer"]],
  ["export { join } from './x'; const dir = __dirname;", ["__dirname"]],
  ["const value = { Buffer };", ["Buffer"]],
  ["setImmediate(run); setImmediate(run);", ["setImmediate"]],
  ["const fs = require('fs');", ["require"]],
  ["function run(process) { process.exit(); } process.cwd();", ["process"]],
  ["{ const Buffer = 1; } Buffer.from('x');", ["Buffer"]],
])("finds the Node globals %j uses", (code, names) => {
  expect(findNodeReferences(code)).toEqual(names);
});

test.each([
  "if (typeof process != 'undefined') run();",
  "const cwd = globalThis.process?.cwd();",
  "const options = { process: true, Buffer: 1 };",
  "class Job { process() {} }",
  "const process = createProcess(); process.run();",
  "var __commonJS = (cb) => cb((exports, module) => { module.exports = 1; });",
  "const { process } = options; process.run();",
  "const { process: run } = options;",
  "// process.env in a comment\nconst text = 'Buffer and process';",
])("finds none in %j", (code) => {
  expect(findNodeReferences(code)).toEqual([]);
});
