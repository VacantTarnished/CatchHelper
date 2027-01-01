import { createZoneFight } from "../../../src/fights/fightKinds";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { USUAL_RULES } from "../../../src/teams/teamRules";
import { RAYQUAZA } from "./pokemonIds";

/** A fight against a legendary in its zone, unless something else is given. Nobody can be sent then. */
export function createBossTask(changes: Partial<BossTask> = {}): BossTask {
  return {
    kind: createZoneFight({ hitPoints: 1, power: 1 }),
    boss: { id: RAYQUAZA, level: 100 },
    pokemon: [],
    rules: USUAL_RULES,
    ...changes,
  };
}
