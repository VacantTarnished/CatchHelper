import type { Fighter } from "../../../fights/model/interfaces/fighter";
import { RULES } from "../../../game/data/gameData";
import { TYPELESS } from "../../../game/types/typeEffect";
import type { StrongestAttack } from "./model/interfaces/strongestAttack";

/** Struggle, which every Pokémon has, and of its attacks the strongest of each type and kind. */
export function getStrongestAttacks({ sources, stats, attacks }: Fighter): StrongestAttack[] {
  const struggle: StrongestAttack = { type: TYPELESS, physical: true, force: RULES.struggleStrength * stats.attack };
  const physicalAttacks: Map<number, StrongestAttack> = new Map();
  const specialAttacks: Map<number, StrongestAttack> = new Map();

  for (const { type, physical, strength, sameTypeStrength } of attacks) {
    const strongest: Map<number, StrongestAttack> = physical ? physicalAttacks : specialAttacks;
    const stat: number = physical ? stats.attack : stats.specialAttack;
    const force: number = stat * (sources.species.types.includes(type) ? sameTypeStrength : strength);

    if (force > (strongest.get(type)?.force ?? 0)) {
      strongest.set(type, { type, physical, force });
    }
  }

  return [struggle, ...physicalAttacks.values(), ...specialAttacks.values()];
}
