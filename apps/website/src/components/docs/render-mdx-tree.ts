import type { Root } from "hast";
import { type CreateEvaluater, toJsxRuntime } from "hast-util-to-jsx-runtime";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

import type { MdxComponents } from "./mdx-body";

/**
 * Turns the JSON `toMdxTree` returns into elements. It reads a component's
 * name from `components` and evaluates nothing else: an attribute or child
 * written as a JavaScript expression, or an `import`, throws.
 */
export function renderMdxTree(tree: string, components: MdxComponents) {
  const createEvaluater: CreateEvaluater = () => ({
    evaluateExpression(expression) {
      const name = expression.type == "Identifier" ? expression.name : "";
      if (Object.hasOwn(components, name)) {
        return components[name];
      }
      throw new Error(
        `MDX bodies take literal values only: \`${name || expression.type}\` would need evaluating code. Write a string attribute, or add the component to the map.`,
      );
    },
    evaluateProgram() {
      throw new Error(
        "MDX bodies take no `import` or `export`: they would need evaluating code.",
      );
    },
  });

  return toJsxRuntime(JSON.parse(tree) as Root, {
    Fragment,
    jsx,
    jsxs,
    components,
    createEvaluater,
  });
}
