import { expect, test } from "vitest";

import { docsTree } from "../../qino/docs";
import { postCollection } from "../../qino/posts";

test("a section landing keeps its intro, and its LinkGrid lists its pages with their Markdown URLs", async () => {
  const markdown = await docsTree.getPageMarkdown("guide");

  expect(markdown).toBe(
    [
      "---",
      'title: "Guide"',
      'description: "Install qino, lay out a project, and run the CLI."',
      'canonical: "https://www.qino.works/docs/guide"',
      "---",
      "",
      "# Guide",
      "",
      "> Install qino, lay out a project, and run the CLI.",
      "",
      "The guide takes a project from installing qino to building with it. Start with [Installation](https://www.qino.works/docs/guide/installation), which adds `@qino/cms` and a first collection, then [Project structure](https://www.qino.works/docs/guide/project-structure) and [Content folder](https://www.qino.works/docs/guide/content-folder), which show where definitions and content files live. The pages after them cover frontmatter, the `qino` CLI, content for AI agents, sites without a filesystem, and the cloud UI. [Philosophy](https://www.qino.works/docs/guide/philosophy) explains what qino leaves out, and why.",
      "",
      "- [Philosophy](https://www.qino.works/docs/guide/philosophy.md): Why qino is a flat-file CMS and what it deliberately leaves out.",
      "- [Installation](https://www.qino.works/docs/guide/installation.md): Add @qino/cms to a project and create a first collection.",
      "- [Project structure](https://www.qino.works/docs/guide/project-structure.md): The qino/ folder, the entry file, and where definitions live.",
      "- [Content folder](https://www.qino.works/docs/guide/content-folder.md): Allowed file types and how collections, trees, and items are laid out on disk.",
      "- [Frontmatter](https://www.qino.works/docs/guide/frontmatter.md): How YAML frontmatter is parsed and which values become which types.",
      "- [CLI](https://www.qino.works/docs/guide/cli.md): The qino command, what each subcommand checks, and how to wire it into a build.",
      "- [Agent-ready content](https://www.qino.works/docs/guide/agent-ready-content.md): Serve AI agents Markdown at your pages' URLs, and build llms.txt from your content.",
      "- [Without a filesystem](https://www.qino.works/docs/guide/without-a-filesystem.md): Read content from a content snapshot where the server can't read files, such as a Cloudflare Worker or another edge runtime.",
      "- [Cloud](https://www.qino.works/docs/guide/cloud.md): Configure how the qino cloud UI publishes, searches, sorts, hides fields, and saves uploads.",
      "",
    ].join("\n"),
  );
});

test("InstallBox becomes its npm command, install by default", async () => {
  const markdown = await docsTree.getPageMarkdown("guide/installation");

  expect(markdown).toContain("```sh\nnpm install @qino/cms zod\n```");
  expect(markdown).toContain(
    "```sh\nnpx skills add useqino/qino --skill set-up-qino-cms\n```",
  );
  expect(markdown).not.toContain("<InstallBox");
});

test("a blog post's InstallBox becomes the npm install command", async () => {
  const markdown = await postCollection.getPageMarkdown("hello-qino");

  expect(markdown).toContain("```sh\nnpm install @qino/cms zod\n```");
  expect(markdown).not.toContain("<InstallBox");
});

// Components agents get as written. A new one in the content fails the test
// below until it's mapped in `qino/` or listed here.
const keptComponents = ["Callout"];

test("every component a page keeps is listed as kept", async () => {
  const [nodes, postSlugs] = await Promise.all([
    docsTree.getFlatTree(),
    postCollection.getAllSlugs(),
  ]);
  const pages = await Promise.all([
    ...nodes.map(async ({ slug }) => ({
      url: docsTree.getMarkdownUrl(slug),
      markdown: await docsTree.getPageMarkdown(slug),
    })),
    ...postSlugs.map(async (slug) => ({
      url: postCollection.getMarkdownUrl(slug),
      markdown: await postCollection.getPageMarkdown(slug),
    })),
  ]);

  // Each component left in a page, with the pages that keep it.
  const kept: Record<string, Array<string>> = {};
  for (const { url, markdown } of pages) {
    expect(markdown, url).not.toBeNull();
    // Code shows components as examples, and TypeScript generics look like
    // tags. A fence closes on one as long or longer.
    const prose = (markdown ?? "")
      .replace(/^(`{3,})[^\n]*\n[\s\S]*?^\1`*[ \t]*$/gm, "")
      .replace(/^(~{3,})[^\n]*\n[\s\S]*?^\1~*[ \t]*$/gm, "")
      .replace(/(`+)[^\n]*?\1/g, "");
    for (const [, name] of prose.matchAll(/<([A-Z][\w.]*)/g)) {
      kept[name] = [...new Set([...(kept[name] ?? []), url])];
    }
  }
  const unlisted = Object.fromEntries(
    Object.entries(kept).filter(([name]) => !keptComponents.includes(name)),
  );
  expect(unlisted).toEqual({});
  expect(Object.keys(kept).sort()).toEqual([...keptComponents].sort());
  // It converts every page, which takes seconds on a loaded CI runner and
  // grows with the docs.
}, 30_000);
