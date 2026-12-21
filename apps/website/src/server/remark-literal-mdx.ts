import type { Nodes, Root } from "mdast";

/**
 * Keeps MDX to what renders without evaluating code: JSX elements with literal
 * or boolean attributes. It drops expressions that hold only a comment, such as
 * `{/* note *\/}`, and throws on any other expression, a spread attribute or
 * an `import` or `export`, naming its line.
 */
export function remarkLiteralMdx() {
  return function transform(tree: Root) {
    check(tree);
  };

  function check(node: Nodes) {
    if ("attributes" in node) {
      for (const attribute of node.attributes) {
        if (
          attribute.type == "mdxJsxExpressionAttribute" ||
          // An expression's value is an object, a boolean attribute's null.
          (attribute.value != null && typeof attribute.value == "object")
        ) {
          fail(node, `<${node.name}> takes literal attributes only`);
        }
      }
    }
    if (!("children" in node)) return;

    node.children = node.children.filter((child) => {
      if (child.type == "mdxjsEsm") {
        fail(child, "MDX bodies take no `import` or `export`");
      }
      if (
        child.type == "mdxFlowExpression" ||
        child.type == "mdxTextExpression"
      ) {
        // Only a comment, which renders nothing.
        if (child.data?.estree?.body.length == 0) return false;
        fail(child, `{${child.value}} is an expression`);
      }
      check(child);
      return true;
    });
  }

  function fail(node: Nodes, problem: string): never {
    throw new Error(
      `Line ${node.position?.start.line}: ${problem}, which would need evaluating code. Write the value as text, or as a string attribute.`,
    );
  }
}
