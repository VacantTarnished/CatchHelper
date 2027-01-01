import { createZoneFight } from "../../fights/fightKinds";
import type { WorldBoss } from "../../game/data/bosses/model/interfaces/worldBoss";
import { WORLD_BOSS } from "../../game/data/bosses/worldBoss";
import type { FightSave } from "../../game/save/model/interfaces/fightSave";
import type { BossTask } from "../../teams/model/interfaces/bossTask";
import { USUAL_RULES } from "../../teams/teamRules";
import { getFreeAttackers } from "./attackers";

/**
 * The fight in which the player can catch the world boss, once its shield has fallen. The game fights it as it does a legendary in its zone.
 * Whoever attacked the shield may fight here all the same. Nothing when the boss is another one than in the game's data.
 */
export function createCaptureTask(bossId: number, save: FightSave): BossTask | undefined {
  const { id, region, level }: WorldBoss = WORLD_BOSS;

  if (bossId !== id) {
    return undefined;
  }

  return {
    kind: createZoneFight(WORLD_BOSS),
    boss: { id, level },
    pokemon: getFreeAttackers(save, region),
    rules: USUAL_RULES,
  };
}
