/** The fields of a form in the game's code that say who it is, how it fights and what it evolves into. */
export const FormField: {
  readonly Id: "id";
  readonly Base: "base";
  readonly Form: "form";
  readonly Types: "types";
  readonly Stats: "stats";
  readonly Single: "single";
  readonly Mega: "mega";
  readonly Tag: "tag";
  readonly Full: "full";
  readonly Plate: "plate";
  readonly Techno: "techno";
  readonly Move: "move";
  readonly Moves: "moves";
  readonly Evolutions: "evo";
} = {
  Id: "id",
  Base: "base",
  Form: "form",
  Types: "types",
  Stats: "stats",
  Single: "single",
  Mega: "mega",
  Tag: "tag",
  Full: "full",
  Plate: "plate",
  Techno: "techno",
  Move: "move",
  Moves: "moves",
  Evolutions: "evo",
} as const;

export type FormField = (typeof FormField)[keyof typeof FormField];
