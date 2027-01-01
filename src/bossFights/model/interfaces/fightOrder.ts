import type { OwnPokemon } from "../../../fights/model/interfaces/ownPokemon";
import type { BossSetup } from "./bossSetup";

/** Some fights of one team against a boss. They always end the same, whoever fights them and whatever was fought before. */
export interface FightOrder {
  setup: BossSetup;
  team: readonly OwnPokemon[];
  /** Together with the place of a fight it decides about the luck in it. */
  seed: number;
  /** The places of the fights among all that the team has with this seed, from `from` up to, but not including, `to`. */
  from: number;
  to: number;
}
