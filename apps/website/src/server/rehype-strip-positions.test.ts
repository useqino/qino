import { expect, test } from "vitest";

import { toMdxTree } from "./to-mdx-tree";

test("the tree carries no source positions, nested nodes included", async () => {
  const tree = await toMdxTree(
    '# Title\n\n<Callout type="note">\n  Some *text*\n</Callout>\n',
  );

  expect(tree).not.toContain('"position"');
  expect(tree).toContain('"Callout"');
});
