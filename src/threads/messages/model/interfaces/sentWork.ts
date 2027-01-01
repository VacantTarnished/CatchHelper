import type { BossSetup } from "../../../../bossFights/model/interfaces/bossSetup";
import type { SentOrder } from "./sentOrder";
import type { SentPokemon } from "./sentPokemon";

/** One message to a worker. Bosses and Pokémon come with the first order that needs them, and the worker keeps them. */
export interface SentWork {
  newSetups: readonly BossSetup[];
  newPokemon: readonly SentPokemon[];
  orders: readonly SentOrder[];
}
