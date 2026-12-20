import type { Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import type { ComponentProps } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

type MarkdownBodyProps = { tree: Root };

/** Elements rendered by a component instead of the plain HTML element. */
const components = {
  a: (props: ComponentProps<"a">) => <a {...props} className="link" />,
};

export function MarkdownBody({ tree }: MarkdownBodyProps) {
  return toJsxRuntime(tree, { Fragment, jsx, jsxs, components });
}
