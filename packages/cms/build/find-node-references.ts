import ts from "typescript";

/** Globals only Node defines. `typeof` checks of them are guards, not uses. */
const NODE_GLOBALS = new Set([
  "process",
  "Buffer",
  "global",
  "__dirname",
  "__filename",
  "require",
  "module",
  "exports",
  "setImmediate",
  "clearImmediate",
]);

/**
 * The Node globals a module's code uses, such as `process` or `Buffer`, each
 * once. A name the module declares anywhere, such as a `module` parameter,
 * isn't a global in it.
 */
export function findNodeReferences(code: string) {
  const source = ts.createSourceFile(
    "module.mjs",
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS,
  );
  const declared = new Set<string>();
  const used = new Set<string>();

  collect(source);
  return [...used].filter((name) => !declared.has(name)).sort();

  function collect(node: ts.Node) {
    if (ts.isIdentifier(node) && NODE_GLOBALS.has(node.text)) {
      if (isDeclarationName(node)) declared.add(node.text);
      else if (isReference(node)) used.add(node.text);
    }
    ts.forEachChild(node, collect);
  }

  function isDeclarationName(node: ts.Identifier) {
    const { parent } = node;
    return (
      ((ts.isVariableDeclaration(parent) ||
        ts.isParameter(parent) ||
        ts.isFunctionDeclaration(parent) ||
        ts.isFunctionExpression(parent) ||
        ts.isClassDeclaration(parent) ||
        ts.isBindingElement(parent) ||
        ts.isImportClause(parent) ||
        ts.isImportSpecifier(parent) ||
        ts.isNamespaceImport(parent)) &&
        parent.name == node) ||
      (ts.isBindingElement(parent) && parent.propertyName == undefined)
    );
  }

  function isReference(node: ts.Identifier) {
    const { parent } = node;
    if (ts.isPropertyAccessExpression(parent) && parent.name == node) {
      return false;
    }
    if (
      (ts.isPropertyAssignment(parent) ||
        ts.isMethodDeclaration(parent) ||
        ts.isPropertyDeclaration(parent) ||
        ts.isGetAccessor(parent) ||
        ts.isSetAccessor(parent) ||
        ts.isExportSpecifier(parent)) &&
      parent.name == node
    ) {
      return false;
    }
    if (ts.isLabeledStatement(parent) && parent.label == node) return false;
    if (ts.isBindingElement(parent) && parent.propertyName == node) {
      return false;
    }
    return !ts.isTypeOfExpression(parent);
  }
}
