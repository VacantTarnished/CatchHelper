import type { BossSetup } from "../../bossFights/model/interfaces/bossSetup";
import type { FightOrder } from "../../bossFights/model/interfaces/fightOrder";
import type { OwnPokemon } from "../../fights/model/interfaces/ownPokemon";
import { SPECIES } from "../../game/data/gameData";
import type { Species } from "../../game/data/model/interfaces/species";
import { getEntryAt } from "../../lists/entryAt";
import type { SentOrder } from "./model/interfaces/sentOrder";
import type { SentPokemon } from "./model/interfaces/sentPokemon";
import { isSentWork } from "./sentWorkCheck";

/** Reads the messages to one worker. Whatever doesn't look like work is an error. */
export class WorkUnpacker {
  private readonly setups: BossSetup[] = [];
  private readonly pokemon: OwnPokemon[] = [];

  unpack(message: unknown): FightOrder[] {
    if (!isSentWork(message)) {
      throw new Error("A worker was sent something else than fights.");
    }

    this.setups.push(...message.newSetups);
    this.pokemon.push(...message.newPokemon.map(toOwnPokemon));

    return message.orders.map(({ setup, team, seed, from, to }: SentOrder) => ({
      setup: getEntryAt(this.setups, setup),
      team: team.map((place: number) => getEntryAt(this.pokemon, place)),
      seed,
      from,
      to,
    }));
  }
}

function toOwnPokemon({ speciesId, ...others }: SentPokemon): OwnPokemon {
  const species: Species | undefined = SPECIES.get(speciesId);

  if (species === undefined) {
    throw new Error(`The game's data has no Pokémon ${speciesId}.`);
  }

  return { ...others, species };
}
