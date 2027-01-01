/** The kinds of code that the parser tells apart, as far as this script has to know them. */
export const NodeType: {
  readonly ArrayExpression: "ArrayExpression";
  readonly ArrayPattern: "ArrayPattern";
  readonly ArrowFunctionExpression: "ArrowFunctionExpression";
  readonly AssignmentExpression: "AssignmentExpression";
  readonly BinaryExpression: "BinaryExpression";
  readonly CallExpression: "CallExpression";
  readonly ChainExpression: "ChainExpression";
  readonly FunctionExpression: "FunctionExpression";
  readonly Identifier: "Identifier";
  readonly Literal: "Literal";
  readonly LogicalExpression: "LogicalExpression";
  readonly MemberExpression: "MemberExpression";
  readonly NewExpression: "NewExpression";
  readonly ObjectExpression: "ObjectExpression";
  readonly Property: "Property";
  readonly SpreadElement: "SpreadElement";
  readonly TemplateLiteral: "TemplateLiteral";
  readonly UnaryExpression: "UnaryExpression";
  readonly VariableDeclaration: "VariableDeclaration";
} = {
  ArrayExpression: "ArrayExpression",
  ArrayPattern: "ArrayPattern",
  ArrowFunctionExpression: "ArrowFunctionExpression",
  AssignmentExpression: "AssignmentExpression",
  BinaryExpression: "BinaryExpression",
  CallExpression: "CallExpression",
  ChainExpression: "ChainExpression",
  FunctionExpression: "FunctionExpression",
  Identifier: "Identifier",
  Literal: "Literal",
  LogicalExpression: "LogicalExpression",
  MemberExpression: "MemberExpression",
  NewExpression: "NewExpression",
  ObjectExpression: "ObjectExpression",
  Property: "Property",
  SpreadElement: "SpreadElement",
  TemplateLiteral: "TemplateLiteral",
  UnaryExpression: "UnaryExpression",
  VariableDeclaration: "VariableDeclaration",
} as const;

export type NodeType = (typeof NodeType)[keyof typeof NodeType];
