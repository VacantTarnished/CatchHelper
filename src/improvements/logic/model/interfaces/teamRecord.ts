import type { OwnedPokemon } from "../../../../game/save/model/interfaces/ownedPokemon";
import type { Sample } from "./sample";

/** What the fights of one team have shown so far. */
export interface TeamRecord {
  readonly team: readonly OwnedPokemon[];
  wins: number;
  /** How well each fight went, from nothing done to a win. */
  readonly success: Sample;
  /** How long the player waits for each win. */
  readonly seconds: Sample;
}
