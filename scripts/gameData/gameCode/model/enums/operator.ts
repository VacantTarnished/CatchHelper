/** The operators with which the game works out some of its data. */
export const Operator: {
  readonly Not: "!";
  readonly Plus: "+";
  readonly Minus: "-";
  readonly Times: "*";
  readonly DividedBy: "/";
  readonly Equals: "===";
  readonly Or: "||";
  readonly And: "&&";
  readonly OrIfMissing: "??";
} = {
  Not: "!",
  Plus: "+",
  Minus: "-",
  Times: "*",
  DividedBy: "/",
  Equals: "===",
  Or: "||",
  And: "&&",
  OrIfMissing: "??",
} as const;

export type Operator = (typeof Operator)[keyof typeof Operator];
