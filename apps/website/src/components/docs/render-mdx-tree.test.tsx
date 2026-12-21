import type { ComponentProps } from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import { sectionCollection } from "../../../qino/sections";
import { readContentPages } from "../../server/read-content-pages";
import { toMdxTree } from "../../server/to-mdx-tree";
import { mdxComponents } from "./mdx-components";
import { renderMdxTree } from "./render-mdx-tree";

type StubProps = ComponentProps<"div"> & { name: string };

/** Renders as `<x-name>`, so a test can see which components a body used. */
function Stub({ name, children }: StubProps) {
  return createElement(`x-${name.toLowerCase()}`, null, children);
}

// The site's components, as stubs: the real ones need a router.
const components = Object.fromEntries(
  Object.keys(mdxComponents).map((name) => [
    name,
    (props: ComponentProps<"div">) => <Stub {...props} name={name} />,
  ]),
);

async function render(markdown: string) {
  return renderToStaticMarkup(
    <>{renderMdxTree(await toMdxTree(markdown), components)}</>,
  );
}

async function readBodies() {
  const sections = await sectionCollection.getAllSlugs();
  return [
    ...(await readContentPages()).map(({ markdown }) => markdown),
    ...(await Promise.all(
      sections.map(
        async (slug) => (await sectionCollection.getEntry(slug)).markdown,
      ),
    )),
  ];
}

describe("renderMdxTree", () => {
  test("renders every MDX body, with every component the content uses", async () => {
    const html = (await Promise.all((await readBodies()).map(render))).join("");

    for (const name of ["Callout", "InstallBox", "LinkGrid", "Underline"]) {
      expect(html).toContain(`<x-${name.toLowerCase()}`);
    }
    for (const tag of ["a", "figure", "table"]) {
      expect(html).toContain(`<x-${tag}>`);
    }
  });

  test("renders literal attributes and HTML elements", async () => {
    expect(
      await render('<Callout type="note">\n\nSee <kbd>K</kbd>.\n\n</Callout>'),
    ).toBe("<x-callout><p>See <kbd>K</kbd>.</p></x-callout>");
  });

  test.each([
    [
      "an expression attribute",
      '<Callout type={"note"} />',
      "`Literal` would need evaluating code",
    ],
    [
      "an expression child",
      "Two is {1 + 1}.",
      "`BinaryExpression` would need evaluating code",
    ],
    [
      "a component missing from the map",
      "<Missing />",
      "`Missing` would need evaluating code",
    ],
    ["an import", 'import x from "y"\n\nText.', "take no `import` or `export`"],
  ])("throws on %s instead of evaluating it", async (_, markdown, message) => {
    await expect(render(markdown)).rejects.toThrow(message);
  });
});
