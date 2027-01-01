/** What decides about the power of a move that doesn't always have the same. */
export const PowerRuleKind: {
  /** It doubles against a target with one of some conditions. */
  readonly TargetCondition: "targetCondition";
  /** It doubles while the one who uses it has one of some conditions. A weakened attack doesn't make it weaker then. */
  readonly OwnCondition: "ownCondition";
  /** It doubles against a target with half of its HP or less. */
  readonly HalfOfTarget: "halfOfTarget";
  /** It shrinks with the HP of the one who uses it. */
  readonly OwnHealth: "ownHealth";
  /** It shrinks with the HP of the target. */
  readonly TargetHealth: "targetHealth";
  /** It grows in steps the fewer HP the one who uses it has. */
  readonly OwnHealthSteps: "ownHealthSteps";
} = {
  TargetCondition: "targetCondition",
  OwnCondition: "ownCondition",
  HalfOfTarget: "halfOfTarget",
  OwnHealth: "ownHealth",
  TargetHealth: "targetHealth",
  OwnHealthSteps: "ownHealthSteps",
} as const;

export type PowerRuleKind = (typeof PowerRuleKind)[keyof typeof PowerRuleKind];
