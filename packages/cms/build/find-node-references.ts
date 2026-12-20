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

// Parsed as TypeScript: in a JavaScript file, TypeScript declares `require`
// itself, as CommonJS does.
const FILE_NAME = "/module.ts";

/**
 * The Node globals a module's code uses, such as `process` or `Buffer`, each
 * once. TypeScript resolves each name in its scope, without any library or
 * types loaded, so a name it can't resolve is a global, and one the module
 * declares, such as a `module` parameter, isn't a global where it's in scope.
 */
export function findNodeReferences(code: string) {
  const source = ts.createSourceFile(
    FILE_NAME,
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const host = ts.createCompilerHost({});
  host.getSourceFile = (fileName) =>
    fileName == FILE_NAME ? source : undefined;
  host.fileExists = (fileName) => fileName == FILE_NAME;
  const checker = ts
    .createProgram({
      rootNames: [FILE_NAME],
      options: { noLib: true, types: [], noResolve: true },
      host,
    })
    .getTypeChecker();
  const used = new Set<string>();

  collect(source);
  return [...used].sort();

  function collect(node: ts.Node) {
    if (
      ts.isIdentifier(node) &&
      NODE_GLOBALS.has(node.text) &&
      isExpression(node) &&
      !ts.isTypeOfExpression(node.parent) &&
      checker.resolveName(node.text, node, ts.SymbolFlags.Value, false) ==
        undefined
    ) {
      used.add(node.text);
    }
    ts.forEachChild(node, collect);
  }
}

/**
 * Whether the identifier is read as a value, not a property name, a label or
 * a name being declared.
 */
function isExpression(node: ts.Identifier) {
  const { parent } = node;
  if (ts.isPropertyAccessExpression(parent)) return parent.expression == node;
  if (ts.isShorthandPropertyAssignment(parent)) return true;
  if (
    ts.isBreakOrContinueStatement(parent) ||
    ts.isLabeledStatement(parent) ||
    ts.isExportSpecifier(parent) ||
    ts.isImportSpecifier(parent) ||
    ts.isImportClause(parent) ||
    ts.isNamespaceImport(parent)
  ) {
    return false;
  }
  if (ts.isBindingElement(parent)) return false;
  if ("name" in parent && parent.name == node) return false;
  return true;
}
