import { createZoneFight } from "../../../src/fights/fightKinds";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { SWITCHED_IDS } from "../../testPage/saves/switchedIds";
import { createBossTask } from "./bossTask";
import { createOwnedPokemon } from "./ownedPokemon";
import { HOOPA } from "./pokemonIds";

/** The best attack of Tyranitar and others against Hoopa. */
export const FOUL_PLAY: string = "foul-play";

/** Somebody who has only some moves switched off, by the id of the Pokémon. Every other one has all of them on. */
export function createSwitchedPokemon(switchedOff: Readonly<Record<number, readonly string[]>> = {}): OwnedPokemon[] {
  return SWITCHED_IDS.map((id: number) =>
    createOwnedPokemon(id, { uid: `switched-${id}`, rank: 4, switchedOffMoves: new Set(switchedOff[id]) }),
  );
}

/** A fight against Hoopa that is close with a power of 3, and sure with a power of 2. */
export function createSwitchedTask(pokemon: readonly OwnedPokemon[], power: number = 3): BossTask {
  return createBossTask({
    kind: createZoneFight({ hitPoints: 4, power }),
    boss: { id: HOOPA, level: 100 },
    pokemon,
  });
}
