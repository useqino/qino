import type { Root } from "hast";
import { type CreateEvaluater, toJsxRuntime } from "hast-util-to-jsx-runtime";
import type { ElementType } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

/** What renders an MDX component, or an HTML element in place of the tag. */
export type MdxComponents = Readonly<Record<string, ElementType>>;

/**
 * Turns the JSON `toMdxTree` returns into elements. `toMdxTree` leaves no
 * expression, so the only names left to resolve are components', which it
 * reads from `components`: one missing from the map throws.
 */
export function renderMdxTree(tree: string, components: MdxComponents) {
  // hast-util-to-jsx-runtime reads a capitalized tag, such as `LinkGrid`, as a
  // JavaScript name, and asks this for its value.
  const createEvaluater: CreateEvaluater = () => ({
    evaluateExpression(expression) {
      const name = expression.type == "Identifier" ? expression.name : "";
      if (Object.hasOwn(components, name)) return components[name];
      throw new Error(
        `<${name || expression.type}> isn't an MDX component: add it to the component map.`,
      );
    },
    evaluateProgram() {
      throw new Error("MDX bodies take no `import` or `export`.");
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
