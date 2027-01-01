import type {
  AnyNode,
  Expression,
  MemberExpression,
  Property,
  SpreadElement,
  Statement,
  VariableDeclaration,
  VariableDeclarator,
} from "acorn";
import { parse } from "acorn";
import { NodeType } from "./model/enums/nodeType.ts";

/** Reads a script of the game as text. Nothing of it is ever run. */
export function parseScript(code: string): AnyNode {
  return parse(code, { ecmaVersion: "latest" });
}

/** What the script assigns to `<anything>.<name>`, such as the list behind `t.POKEDEX=`. */
export function findAssignedValue(script: AnyNode, name: string): AnyNode {
  const found: AnyNode[] = findAssignedValues(script, name);
  const [first, ...others]: AnyNode[] = found;

  if (first === undefined || others.length > 0) {
    throw new Error(`Expected exactly one assignment to "${name}" in the game's code, found ${found.length}.`);
  }

  return first;
}

/** In the order of the code. */
export function findAssignedValues(script: AnyNode, name: string): AnyNode[] {
  return listNodes(script).flatMap((node: AnyNode) =>
    node.type === NodeType.AssignmentExpression && isMember(node.left) && getMemberName(node.left) === name
      ? [node.right]
      : [],
  );
}

/** The names in front of `.<member>`, such as the `t` of `t.POKEDEX`. The short names of the game's code can be others in every version. */
export function findOwnerNames(code: AnyNode, member: string): string[] {
  return listNodes(code).flatMap((node: AnyNode) =>
    isMember(node) && getMemberName(node) === member && node.object.type === NodeType.Identifier
      ? [node.object.name]
      : [],
  );
}

/** The innermost function with this position of the code in it. */
export function findFunctionAround(script: AnyNode, position: number): AnyNode {
  // An inner function comes after the one around it.
  const innermost: AnyNode | undefined = listNodes(script).findLast(
    ({ type, start, end }: AnyNode) => type === NodeType.FunctionExpression && start <= position && position < end,
  );

  if (innermost === undefined) {
    throw new Error(`There is no function around position ${position} of the game's code.`);
  }

  return innermost;
}

/** All the code inside of a piece of code and that itself, in the order in which it is written. */
function listNodes(code: AnyNode): AnyNode[] {
  const nodes: AnyNode[] = [];
  const waiting: AnyNode[] = [code];

  for (let node: AnyNode | undefined = waiting.pop(); node !== undefined; node = waiting.pop()) {
    nodes.push(node);
    // The last one that waits is the next one, so the children have to wait in the opposite order.
    waiting.push(...getChildren(node).reverse());
  }

  return nodes;
}

function getChildren(node: AnyNode): AnyNode[] {
  // The parser has its own fields for every kind of code, with a piece of code, a list of them or anything else in it.
  return (Object.values(node) as unknown[]).flat().filter(isNode);
}

function isNode(value: unknown): value is AnyNode {
  return typeof value === "object" && value !== null && "type" in value && typeof value.type === "string";
}

/** The value of a constant that a function declares outside of any inner block. */
export function findDeclaredValue(node: AnyNode, name: string): AnyNode {
  const statements: Statement[] = node.type === NodeType.FunctionExpression ? node.body.body : [];
  const value: Expression | null | undefined = statements
    .flatMap((statement: Statement) => (statement.type === NodeType.VariableDeclaration ? statement.declarations : []))
    .find(({ id }: VariableDeclarator) => id.type === NodeType.Identifier && id.name === name)?.init;

  if (!value) {
    throw new Error(`The game's code declares no "${name}" where it is expected.`);
  }

  return value;
}

/** Every value that a function declares outside of any inner block, in the order of the code. */
export function findDeclaredValues(node: AnyNode): AnyNode[] {
  return node.type === NodeType.FunctionExpression ? node.body.body.flatMap(getValuesOfStatement) : [];
}

function getValuesOfStatement(statement: Statement): AnyNode[] {
  return statement.type === NodeType.VariableDeclaration ? getInitialValues(statement) : [];
}

/** The first values that a `function(){const a=…,b=…` declares. That is where the game keeps the data of such a part. */
export function findFirstDeclaredValues(call: AnyNode): AnyNode[] {
  const [first]: Statement[] = getStatements(call);

  if (first?.type !== NodeType.VariableDeclaration) {
    throw new Error("Expected such a function to start with its data.");
  }

  return getInitialValues(first);
}

/** Every value that a `function(){…}()` declares outside of any inner block, in the order of the code. */
export function findAllDeclaredValues(call: AnyNode): AnyNode[] {
  return getStatements(call).flatMap(getValuesOfStatement);
}

function getStatements(call: AnyNode): Statement[] {
  if (call.type !== NodeType.CallExpression || call.callee.type !== NodeType.FunctionExpression) {
    throw new Error(`Expected a function that is called on the spot, found ${call.type}.`);
  }

  return call.callee.body.body;
}

function getInitialValues({ declarations }: VariableDeclaration): AnyNode[] {
  return declarations.flatMap(({ init }: VariableDeclarator) => (init ? [init] : []));
}

/** The code of one property inside an object literal, found by the names on the way to it. */
export function findProperty(node: AnyNode, ...path: string[]): AnyNode {
  let current: AnyNode = node;

  for (const name of path) {
    if (current.type !== NodeType.ObjectExpression) {
      throw new Error(`Expected an object around "${name}" (${path.join(".")}), found ${current.type}.`);
    }

    const match: Property | SpreadElement | undefined = current.properties.find((entry: Property | SpreadElement) =>
      isPropertyNamed(entry, name),
    );

    if (match?.type !== NodeType.Property) {
      throw new Error(`"${path.join(".")}" is missing in the game's code.`);
    }

    current = match.value;
  }

  return current;
}

/** Whether this is an object literal with such a property. */
export function hasProperty(node: AnyNode, name: string): boolean {
  return (
    node.type === NodeType.ObjectExpression &&
    node.properties.some((entry: Property | SpreadElement) => isPropertyNamed(entry, name))
  );
}

function isPropertyNamed(entry: Property | SpreadElement, name: string): boolean {
  return entry.type === NodeType.Property && getPropertyName(entry.key) === name;
}

export function getPropertyName(key: AnyNode): string {
  if (key.type === NodeType.Identifier) {
    return key.name;
  }

  if (key.type === NodeType.Literal) {
    return String(key.value);
  }

  throw new Error(`A property name of the kind ${key.type} is not understood.`);
}

export function isMember(node: AnyNode): node is MemberExpression {
  return node.type === NodeType.MemberExpression;
}

/** The name behind the dot, or the text in the brackets. Nothing when the brackets hold anything else. */
export function getMemberName({ computed, property }: MemberExpression): string | undefined {
  if (computed) {
    return property.type === NodeType.Literal && typeof property.value === "string" ? property.value : undefined;
  }

  return property.type === NodeType.Identifier ? property.name : undefined;
}
