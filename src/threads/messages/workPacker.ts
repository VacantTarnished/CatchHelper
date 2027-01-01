import type { BossSetup } from "../../bossFights/model/interfaces/bossSetup";
import type { FightOrder } from "../../bossFights/model/interfaces/fightOrder";
import type { OwnPokemon } from "../../fights/model/interfaces/ownPokemon";
import type { SentPokemon } from "./model/interfaces/sentPokemon";
import type { SentWork } from "./model/interfaces/sentWork";
import type { Complete } from "./model/types/complete";

/** Writes the messages to one worker, and remembers what that one knows already. */
export class WorkPacker {
  private readonly setups: Map<BossSetup, number> = new Map();
  private readonly pokemon: Map<OwnPokemon, number> = new Map();

  pack(orders: readonly FightOrder[]): SentWork {
    const newSetups: BossSetup[] = [];
    const newPokemon: SentPokemon[] = [];

    return {
      newSetups,
      newPokemon,
      orders: orders.map(({ setup, team, seed, from, to }: FightOrder) => ({
        setup: getPlace(setup, this.setups, () => newSetups.push(toSentSetup(setup))),
        team: team.map((member: OwnPokemon) =>
          getPlace(member, this.pokemon, () => newPokemon.push(toSentPokemon(member))),
        ),
        seed,
        from,
        to,
      })),
    };
  }
}

function getPlace<Entry>(entry: Entry, places: Map<Entry, number>, send: () => void): number {
  const known: number | undefined = places.get(entry);

  if (known !== undefined) {
    return known;
  }

  const place: number = places.size;
  places.set(entry, place);
  send();

  return place;
}

/** What is handed over as a boss can hold more than the fights need, such as all of the player's Pokémon. */
function toSentSetup({ kind, boss, otherForms, companions }: BossSetup): Complete<BossSetup> {
  return { kind, boss, otherForms, companions };
}

function toSentPokemon({
  species,
  level,
  rank,
  shiny,
  shinyBonus,
  taste,
  switchedOffMoves,
}: OwnPokemon): Complete<SentPokemon> {
  return { speciesId: species.id, level, rank, shiny, shinyBonus, taste, switchedOffMoves };
}
