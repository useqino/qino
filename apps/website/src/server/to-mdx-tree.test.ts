import { describe, expect, test } from "vitest";

import { toMdxTree } from "./to-mdx-tree";

describe("toMdxTree", () => {
  test("carries no source positions, on nodes or MDX attributes", async () => {
    const tree = await toMdxTree(
      '# Title\n\n<Callout type="note">\n  Some *text*\n</Callout>\n',
    );

    expect(tree).not.toContain('"position"');
    expect(tree).toContain('"name":"Callout"');
  });

  test("drops an expression that holds only a comment", async () => {
    const tree = await toMdxTree(
      "Before {/* a note */} after.\n\n{/* alone */}\n",
    );

    expect(tree).not.toContain("mdx");
    expect(tree).toContain("Before ");
  });

  test("keeps a boolean attribute, which holds no code", async () => {
    const tree = await toMdxTree("<details open>\n\nMore.\n\n</details>\n");

    expect(tree).toContain('"name":"open","value":null');
  });

  test.each([
    [
      "an expression child",
      "Two\n\nis {1 + 1}.",
      "Line 3: {1 + 1} is an expression",
    ],
    [
      "an expression naming a component",
      "See {Callout}.",
      "Line 1: {Callout} is an expression",
    ],
    [
      "an expression attribute",
      '<Callout type={"note"} />',
      "Line 1: <Callout> takes literal attributes only",
    ],
    [
      "a spread attribute",
      "<Callout {...props} />",
      "Line 1: <Callout> takes literal attributes only",
    ],
    [
      "an import",
      'import x from "y"\n\nText.',
      "Line 1: MDX bodies take no `import` or `export`",
    ],
  ])("throws on %s, naming its line", async (_, markdown, message) => {
    await expect(toMdxTree(markdown)).rejects.toThrow(message);
  });
});
