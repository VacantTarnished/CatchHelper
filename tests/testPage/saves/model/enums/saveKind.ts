/** The saves that the test page offers, by the names that stand in its address. */
export const SaveKind: {
  readonly Many: "many";
  readonly Packed: "packed";
  readonly Fast: "fast";
  readonly Usual: "usual";
  readonly Veteran: "veteran";
  readonly Few: "few";
  readonly Weak: "weak";
  readonly LongNames: "longNames";
  readonly LongShinyNames: "longShinyNames";
  readonly Megas: "megas";
  readonly Twins: "twins";
  readonly Copies: "copies";
  readonly Legendaries: "legendaries";
  readonly SwitchedOff: "switchedOff";
  readonly Switches: "switches";
  readonly One: "one";
  readonly None: "none";
  readonly UsedToday: "usedToday";
  readonly UsedYesterday: "usedYesterday";
  readonly AllSent: "allSent";
  readonly Underway: "underway";
  readonly Lent: "lent";
  readonly OddExpedition: "oddExpedition";
  readonly Fighting: "fighting";
  readonly Away: "away";
  readonly Resting: "resting";
  readonly FoughtArceus: "foughtArceus";
  readonly ToLevel: "toLevel";
  readonly ToLevelWithoutCandy: "toLevelWithoutCandy";
  readonly ToLevelEarly: "toLevelEarly";
  readonly ToLevelLinked: "toLevelLinked";
  readonly ToLevelRankedTwin: "toLevelRankedTwin";
  readonly NewTheme: "newTheme";
  readonly NewThemes: "newThemes";
  readonly NoTheme: "noTheme";
  readonly Broken: "broken";
  readonly Missing: "missing";
} = {
  Many: "many",
  Packed: "packed",
  Fast: "fast",
  Usual: "usual",
  Veteran: "veteran",
  Few: "few",
  Weak: "weak",
  LongNames: "longNames",
  LongShinyNames: "longShinyNames",
  Megas: "megas",
  Twins: "twins",
  Copies: "copies",
  Legendaries: "legendaries",
  SwitchedOff: "switchedOff",
  Switches: "switches",
  One: "one",
  None: "none",
  UsedToday: "usedToday",
  UsedYesterday: "usedYesterday",
  AllSent: "allSent",
  Underway: "underway",
  Lent: "lent",
  OddExpedition: "oddExpedition",
  Fighting: "fighting",
  Away: "away",
  Resting: "resting",
  FoughtArceus: "foughtArceus",
  ToLevel: "toLevel",
  ToLevelWithoutCandy: "toLevelWithoutCandy",
  ToLevelEarly: "toLevelEarly",
  ToLevelLinked: "toLevelLinked",
  ToLevelRankedTwin: "toLevelRankedTwin",
  NewTheme: "newTheme",
  NewThemes: "newThemes",
  NoTheme: "noTheme",
  Broken: "broken",
  Missing: "missing",
} as const;

export type SaveKind = (typeof SaveKind)[keyof typeof SaveKind];
