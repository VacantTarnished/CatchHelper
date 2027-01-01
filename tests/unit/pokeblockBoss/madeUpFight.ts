import type { Attacker } from "../../../src/pokeblockBoss/logic/attackers/model/interfaces/attacker";
import type { BossBar } from "../../../src/pokeblockBoss/logic/boss/model/interfaces/bossBar";
import type { DayBoss } from "../../../src/pokeblockBoss/logic/boss/model/interfaces/dayBoss";
import type { Move } from "../../../src/game/data/model/interfaces/move";
import { createAttack } from "../madeUp/fighter";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { SNORLAX } from "../madeUp/pokemonIds";

const MOST_BARS: number = 2;
const MOVE: Move = createAttack();
const STATS: BossBar["stats"] = { attack: 100, defense: 100, specialAttack: 100, specialDefense: 100 };

/** A boss with one move, which it uses every five seconds. `bars` are the HP of up to two of them. */
export function createMadeUpBoss({ bars, hitsAll = false }: { bars: readonly number[]; hitsAll?: boolean }): DayBoss {
  return {
    types: [0],
    bars: bars.map((hitPoints: number) => ({ level: 100, rank: 0, hitPoints, stats: STATS })),
    moves: [{ move: MOVE, hitsAll }],
    timeBetweenStrikes: 5,
  };
}

/** One with 1000 HP, who deals and takes the same in every bar. */
export function createMadeUpAttacker({ damage = 10, harm = 0 }: { damage?: number; harm?: number } = {}): Attacker {
  return {
    pokemon: createOwnedPokemon(SNORLAX),
    group: "made-up",
    hitPoints: 1000,
    damageByBar: Array<number>(MOST_BARS).fill(damage),
    harmByBar: Array<number[]>(MOST_BARS).fill([harm]),
  };
}
