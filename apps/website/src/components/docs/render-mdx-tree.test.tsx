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

/**
 * Renders as `<x-name>` with its props as JSON, so a test can see which
 * components a body used, and with what.
 */
function Stub({ name, children, ...props }: StubProps) {
  const sorted = Object.fromEntries(Object.entries(props).sort());
  return createElement(
    `x-${name.toLowerCase()}`,
    { "data-props": JSON.stringify(sorted) },
    children,
  );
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
      expect(html).toContain(`<x-${tag} data-props=`);
    }
  });

  test("renders literal attributes and HTML elements", async () => {
    expect(
      await render('<Callout type="note">\n\nSee <kbd>K</kbd>.\n\n</Callout>'),
    ).toBe(
      '<x-callout data-props="{&quot;type&quot;:&quot;note&quot;}"><p>See <kbd>K</kbd>.</p></x-callout>',
    );
  });

  test("renders code titles, highlighting and heading anchors", async () => {
    const html = await render(
      '## Set it up\n\n```ts title="qino/index.ts"\nconst a = 1;\n```\n',
    );

    expect(html).toContain(
      '<h2 id="set-it-up"><x-a data-props="{&quot;href&quot;:&quot;#set-it-up&quot;}">Set it up</x-a></h2>',
    );
    expect(html).toContain("&quot;data-title&quot;:&quot;qino/index.ts&quot;");
    expect(html).toContain('<span class="hljs-keyword">const</span>');
  });

  test("throws on a component missing from the map", async () => {
    await expect(render("<Missing />")).rejects.toThrow(
      "<Missing> isn't an MDX component: add it to the component map.",
    );
  });
});
