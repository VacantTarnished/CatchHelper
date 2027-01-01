import type {
  AnyNode,
  ArrowFunctionExpression,
  BinaryExpression,
  CallExpression,
  Expression,
  Literal,
  LogicalExpression,
  MemberExpression,
  NewExpression,
  Pattern,
  Property,
  SpreadElement,
  TemplateElement,
  TemplateLiteral,
  UnaryExpression,
} from "acorn";
import { toFields, toList } from "./checkedConversions.ts";
import { findAssignedValue, getMemberName, getPropertyName, isMember } from "./codeSearch.ts";
import { ListMethod } from "./model/enums/listMethod.ts";
import type { Fields } from "./model/types/fields.ts";
import { NodeType } from "./model/enums/nodeType.ts";
import { Operator } from "./model/enums/operator.ts";
import type { GameValue } from "./model/types/gameValue.ts";
import type { InterpretedFunction } from "./model/types/interpretedFunction.ts";
import type { Scope } from "./model/types/scope.ts";

const NO_NAMES: Scope = new Map();
/** How the parser marks a property with a plain value, and not one that is a function called for its value. */
const PLAIN_PROPERTY: string = "init";
/** The name of JavaScript's own type for a set. */
const SET: string = "Set";

/** The value that the script assigns to `<anything>.<name>`. */
export function readAssignedValue(script: AnyNode, name: string): GameValue {
  return readValue(findAssignedValue(script, name));
}

/**
 * Works out the value of a piece of data by reading it. It knows only what the game's data is made of: literals,
 * spreads, simple operators, and lists that are built with `map`, `filter` and the like. Anything else is an error,
 * because then the game has changed how it writes its data.
 *
 * It calls itself for every part of the piece, through the functions below: lists, objects and operators stand inside of
 * each other to any depth, and each needs the values of its parts first.
 */
export function readValue(node: AnyNode, scope: Scope = NO_NAMES): GameValue {
  switch (node.type) {
    case NodeType.Literal:
      return readLiteral(node);
    case NodeType.TemplateLiteral:
      return readTemplate(node, scope);
    case NodeType.ArrayExpression:
      return node.elements.flatMap((element: Expression | SpreadElement | null) => readElement(element, scope));
    case NodeType.ObjectExpression:
      return Object.fromEntries(
        node.properties.flatMap((entry: Property | SpreadElement) => readProperty(entry, scope)),
      );
    case NodeType.UnaryExpression:
      return calculateUnary(node, scope);
    case NodeType.BinaryExpression:
      return calculateBinary(node, scope);
    case NodeType.LogicalExpression:
      return calculateLogical(node, scope);
    case NodeType.Identifier:
      return getNamedValue(node.name, scope);
    case NodeType.ChainExpression:
      return readValue(node.expression, scope);
    case NodeType.MemberExpression:
      return readMember(node, scope);
    case NodeType.ArrowFunctionExpression:
      return interpretFunction(node, scope);
    case NodeType.CallExpression:
      return readListCall(node, scope);
    case NodeType.NewExpression:
      return readSet(node, scope);
    default:
      throw new Error(`Code of the kind ${node.type} is not understood as data.`);
  }
}

function readLiteral({ value, raw }: Literal): GameValue {
  if (typeof value === "bigint" || value instanceof RegExp) {
    throw new Error(`${String(raw)} is not understood as data.`);
  }

  return value;
}

/** A JavaScript template such as `Mega ${name}`: its fixed parts, each with the value of the gap behind it. */
function readTemplate({ quasis, expressions }: TemplateLiteral, scope: Scope): string {
  return quasis
    .map((part: TemplateElement, index: number) => (part.value.cooked ?? "") + readGap(expressions[index], scope))
    .join("");
}

/** The text for one gap of a template. Behind the last part there is none. */
function readGap(gap: AnyNode | undefined, scope: Scope): string {
  return gap === undefined ? "" : toPlainText(readValue(gap, scope));
}

/** What JavaScript makes of a value inside of a text. Lists and objects are never meant to stand in one. */
function toPlainText(value: GameValue): string {
  if (typeof value === "object" && value !== null) {
    throw new Error("A list or an object in the middle of a text is not understood as data.");
  }

  return String(value);
}

/** A spread stands for several elements. */
function readElement(element: AnyNode | null, scope: Scope): GameValue[] {
  if (element === null) {
    throw new Error("A list with a gap is not understood as data.");
  }

  if (element.type === NodeType.SpreadElement) {
    return toList(readValue(element.argument, scope), "a spread");
  }

  return [readValue(element, scope)];
}

/** The name and the value of a property. A spread stands for several. */
function readProperty(entry: AnyNode, scope: Scope): [string, GameValue][] {
  if (entry.type === NodeType.SpreadElement) {
    return Object.entries(toFields(readValue(entry.argument, scope), "a spread"));
  }

  if (entry.type !== NodeType.Property || entry.kind !== PLAIN_PROPERTY || entry.computed) {
    throw new Error("A property that is worked out while the game runs is not understood as data.");
  }

  return [[getPropertyName(entry.key), readValue(entry.value, scope)]];
}

function calculateUnary({ operator, argument }: UnaryExpression, scope: Scope): GameValue {
  const value: GameValue = readValue(argument, scope);

  switch (operator) {
    case Operator.Not:
      return !value;
    case Operator.Minus:
      return -Number(value);
    default:
      throw createOperatorError(operator);
  }
}

function createOperatorError(operator: string): Error {
  return new Error(`The operator ${operator} is not understood.`);
}

function calculateBinary({ operator, left: leftNode, right: rightNode }: BinaryExpression, scope: Scope): GameValue {
  const left: GameValue = readValue(leftNode, scope);
  const right: GameValue = readValue(rightNode, scope);

  switch (operator) {
    case Operator.Plus:
      return typeof left === "string" || typeof right === "string"
        ? toPlainText(left) + toPlainText(right)
        : Number(left) + Number(right);
    case Operator.Minus:
      return Number(left) - Number(right);
    case Operator.Times:
      return Number(left) * Number(right);
    case Operator.DividedBy:
      return Number(left) / Number(right);
    case Operator.Equals:
      return left === right;
    default:
      throw createOperatorError(operator);
  }
}

/** The right side is only read when the left one doesn't decide already. */
function calculateLogical({ operator, left: leftNode, right }: LogicalExpression, scope: Scope): GameValue {
  const left: GameValue = readValue(leftNode, scope);

  switch (operator) {
    case Operator.Or:
      return left ? left : readValue(right, scope);
    case Operator.And:
      return left ? readValue(right, scope) : left;
    case Operator.OrIfMissing:
      return left ?? readValue(right, scope);
    default:
      throw createOperatorError(operator);
  }
}

function getNamedValue(name: string, scope: Scope): GameValue {
  if (!scope.has(name)) {
    throw new Error(`The name "${name}" is not known where the game's data uses it.`);
  }

  return scope.get(name);
}

function readMember(node: MemberExpression, scope: Scope): GameValue {
  const owner: GameValue = readValue(node.object, scope);
  const key: string | undefined = getMemberName(node);

  if (key === undefined) {
    throw new Error("A value whose name is worked out while the game runs is not understood as data.");
  }

  if (owner === undefined && node.optional) {
    return undefined;
  }

  const fields: Fields = toFields(owner, `what "${key}" is read from`);

  if (!Object.hasOwn(fields, key)) {
    throw new Error(`There is no "${key}" where the game's data reads one.`);
  }

  return fields[key];
}

function interpretFunction({ params, body }: ArrowFunctionExpression, scope: Scope): InterpretedFunction {
  return (...values: GameValue[]) => {
    const namedValues: [string, GameValue][] = params.flatMap((parameter: Pattern, index: number) =>
      nameValues(parameter, values[index]),
    );

    return readValue(body, new Map([...scope, ...namedValues]));
  };
}

/** The names that a parameter gives: one, or those of a list such as `[id, name]` to its entries. */
function nameValues(parameter: Pattern, value: GameValue): [string, GameValue][] {
  if (parameter.type !== NodeType.ArrayPattern) {
    return [[getParameterName(parameter), value]];
  }

  const entries: GameValue[] = toList(value, "a parameter");

  return parameter.elements.flatMap((element: Pattern | null, index: number): [string, GameValue][] =>
    element === null ? [] : [[getParameterName(element), entries[index]]],
  );
}

function getParameterName(parameter: Pattern): string {
  if (parameter.type !== NodeType.Identifier) {
    throw new Error(`A parameter of the kind ${parameter.type} is not understood.`);
  }

  return parameter.name;
}

function readListCall({ callee, arguments: [argument] }: CallExpression, scope: Scope): GameValue {
  if (!isMember(callee) || argument === undefined) {
    throw new Error("Only calls that build a list are understood as data.");
  }

  const list: GameValue[] = toList(readValue(callee.object, scope), "a call that builds one");
  const visitor: GameValue = readValue(argument, scope);
  const method: string | undefined = getMemberName(callee);

  if (typeof visitor !== "function") {
    throw new Error(`The call "${String(method)}" without a function is not understood as data.`);
  }

  switch (method) {
    case ListMethod.Map:
      return list.map((entry: GameValue, index: number) => visitor(entry, index));
    case ListMethod.FlatMap:
      return list.flatMap((entry: GameValue, index: number) => visitor(entry, index));
    case ListMethod.Filter:
      return list.filter((entry: GameValue, index: number) => visitor(entry, index));
    case ListMethod.Some:
      return list.some((entry: GameValue, index: number) => visitor(entry, index));
    default:
      throw new Error(`The call "${String(method)}" is not understood as data.`);
  }
}

/** A set is read as the list that it is made of. */
function readSet({ callee, arguments: [list] }: NewExpression, scope: Scope): GameValue[] {
  if (callee.type !== NodeType.Identifier || callee.name !== SET || list === undefined) {
    throw new Error("Only a set of listed values is understood as data.");
  }

  return toList(readValue(list, scope), "a set");
}
