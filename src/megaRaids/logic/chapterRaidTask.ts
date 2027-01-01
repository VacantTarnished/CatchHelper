import { getFreePokemon } from "../../availability/freePokemon";
import { createChapterRaidFight } from "../../fights/fightKinds";
import { toTypeFactors } from "../../fights/typeFactors";
import { findChapterMegaRaid, SHINY_BOSS_STAT_FACTOR } from "../../game/data/bosses/chapterMegaRaids";
import type { ChapterMegaRaid } from "../../game/data/bosses/model/interfaces/chapterMegaRaid";
import { RULES } from "../../game/data/gameData";
import type { FightSave } from "../../game/save/model/interfaces/fightSave";
import type { BossTask } from "../../teams/model/interfaces/bossTask";
import { USUAL_RULES } from "../../teams/teamRules";
import type { ChapterRaidChoice } from "../model/interfaces/chapterRaidChoice";

/** Nothing when the game's data doesn't know the raid. */
export function createChapterRaidTask({ bossId, shiny }: ChapterRaidChoice, save: FightSave): BossTask | undefined {
  const raid: ChapterMegaRaid | undefined = findChapterMegaRaid(bossId);

  if (raid === undefined) {
    return undefined;
  }

  const { region, hitPoints, power, typeFactors }: ChapterMegaRaid = raid;

  return {
    pokemon: getFreePokemon(save, region),
    kind: createChapterRaidFight({ hitPoints, power, typeFactors: toTypeFactors(typeFactors) }),
    boss: { id: bossId, level: RULES.maxLevel, statFactor: shiny ? SHINY_BOSS_STAT_FACTOR : undefined },
    rules: USUAL_RULES,
  };
}
