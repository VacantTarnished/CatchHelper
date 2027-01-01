import { createEliteFight } from "../../../src/fights/fightKinds";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { createBossTask } from "./bossTask";
import { FIRE_ARCEUS, ICE_ARCEUS, WATER_ARCEUS } from "./pokemonIds";

/** A boss that takes three forms during the fight, each time in another order, as the Elite of the world boss does. */
export function createChangingBossTask(pokemon: readonly OwnedPokemon[]): BossTask {
  const [boss = { id: FIRE_ARCEUS, level: 100 }, ...otherForms]: BossTask["boss"][] = [
    FIRE_ARCEUS,
    WATER_ARCEUS,
    ICE_ARCEUS,
  ].map((id: number) => ({ id, level: 100, rank: 1 }));

  return createBossTask({
    kind: createEliteFight({
      tier: 1,
      hitPoints: 1,
      power: 0.3,
      burstMovesOfForms: ["judgment-fire", "judgment-water", "judgment-ice"],
    }),
    boss,
    otherForms,
    pokemon,
  });
}
