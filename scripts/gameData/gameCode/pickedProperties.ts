import type { AnyNode, Expression, Property, SpreadElement } from "acorn";
import { getPropertyName } from "./codeSearch.ts";
import { NodeType } from "./model/enums/nodeType.ts";

/**
 * The same list of objects with only these of their properties. `readValue` can then read it although the others are worked out by
 * code that is not understood as data. Objects that a `map` makes are included. What is spread into an object is left out, because
 * it can't be told what it holds.
 *
 * It calls itself, because code is nested to a depth that nobody knows: a list can hold a `map` over another list, and so on.
 */
export function pickProperties<Node extends AnyNode>(node: Node, names: readonly string[]): Node {
  switch (node.type) {
    case NodeType.ArrayExpression:
      return {
        ...node,
        elements: node.elements.map(
          (element: Expression | SpreadElement | null) => element && pickProperties(element, names),
        ),
      };
    case NodeType.SpreadElement:
      return { ...node, argument: pickProperties(node.argument, names) };
    case NodeType.CallExpression:
      return {
        ...node,
        arguments: node.arguments.map((argument: Expression | SpreadElement) => pickProperties(argument, names)),
      };
    case NodeType.ArrowFunctionExpression:
      return { ...node, body: pickProperties(node.body, names) };
    case NodeType.ObjectExpression:
      return {
        ...node,
        properties: node.properties.filter(
          (entry: Property | SpreadElement) =>
            entry.type === NodeType.Property && names.includes(getPropertyName(entry.key)),
        ),
      };
    default:
      return node;
  }
}
