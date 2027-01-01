import type { ShinyRaidHelpers } from "./shinyRaidHelpers";

/** How strong the boss of a shiny raid is. Any Pokémon can be one, so there are rules for all instead of a list. */
export interface ShinyRaidRules {
  /** The strength of a boss whose base stats add up to `statTotal`. The weaker the others are, the more they get. */
  hitPoints: number;
  power: number;
  statTotal: number;
  /** How quickly the hit points and the power grow for those with lower stats. */
  hitPointExponent: number;
  powerExponent: number;
  /** What the strength of single Pokémon is multiplied with in addition, by their id. */
  adjustments: Readonly<Record<string, number>>;
  /** What the stats of the boss are multiplied with for being shiny. */
  statFactor: number;
  /** What each weather in a raid multiplies damage with, as pairs of the type's position and the factor. */
  weathers: Readonly<Record<string, readonly (readonly number[])[]>>;
  /** In every weather the types of the boss get this in addition. */
  ownTypeFactor: number;
  helpers: ShinyRaidHelpers;
}
