import { MDXRemote } from "next-mdx-remote";
import type { ComponentProps } from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { sectionCollection } from "../../qino/sections";
import { MdxBody } from "../components/docs/mdx-body";
import { readContentPages } from "./read-content-pages";
import { serializeMdx } from "./serialize-mdx";
import { toMdxTree } from "./to-mdx-tree";

type StubProps = ComponentProps<"div">;

/**
 * A component that renders its name and props, so both pipelines must pass
 * every component the same props.
 */
function stub(name: string) {
  return function Stub({ children, ...props }: StubProps) {
    const sorted = Object.fromEntries(Object.entries(props).sort());
    return createElement(
      `x-${name.toLowerCase()}`,
      { "data-props": JSON.stringify(sorted) },
      children,
    );
  };
}

const components = Object.fromEntries(
  [
    "Callout",
    "InstallBox",
    "LinkGrid",
    "Underline",
    "Brand",
    "a",
    "figure",
    "table",
  ].map((name) => [name, stub(name)]),
);

async function readSections() {
  const slugs = await sectionCollection.getAllSlugs();
  return Promise.all(
    slugs.map(async (slug) => ({
      slug: `sections/${slug}`,
      markdown: (await sectionCollection.getEntry(slug)).markdown,
    })),
  );
}

const pages = [...(await readContentPages()), ...(await readSections())];

test("reads every MDX body", () => {
  expect(pages.length).toBeGreaterThan(60);
});

test.each(pages.map((page) => [page.slug, page.markdown]))(
  "%s renders the same HTML without next-mdx-remote",
  async (_, markdown) => {
    const before = renderToStaticMarkup(
      <MDXRemote {...(await serializeMdx(markdown))} components={components} />,
    );
    const after = renderToStaticMarkup(
      <MdxBody tree={await toMdxTree(markdown)} components={components} />,
    );

    expect(after).toBe(before);
  },
);
