import { Underline } from "../marketing/underline";
import { Callout } from "./callout";
import { CodeFigure } from "./code-figure";
import { DocsInstallBox } from "./docs-install-box";
import { DocsTable } from "./docs-table";
import { LinkGrid } from "./link-grid";
import { MdxLink } from "./mdx-link";
import type { MdxComponents } from "./render-mdx-tree";

export const mdxComponents: MdxComponents = {
  Callout,
  InstallBox: DocsInstallBox,
  LinkGrid,
  Underline,
  a: MdxLink,
  figure: CodeFigure,
  table: DocsTable,
};
