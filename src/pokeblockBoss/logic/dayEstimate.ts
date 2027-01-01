import { EstimateKind } from "../../estimates/model/enums/estimateKind";
import type { ReachedStrength } from "../../estimates/model/interfaces/reachedStrength";
import { SEEDS_OF_ESTIMATE } from "../../estimates/seeds";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import { getEntryAt } from "../../lists/entryAt";
import { findMedian } from "../../lists/median";
import type { Portions } from "../../pacing/portions";
import { RandomNumbers } from "../../random/randomNumbers";
import type { DayChoice } from "../model/interfaces/dayChoice";
import { createAttacker } from "./attackers/attacker";
import type { Attacker } from "./attackers/model/interfaces/attacker";
import { createDayBoss, describeUnknownBoss } from "./boss/dayBoss";
import type { BossBar } from "./boss/model/interfaces/bossBar";
import type { DayBoss } from "./boss/model/interfaces/dayBoss";
import { DrawnFight } from "./fight/drawnFight";

/** All fights of a team end at one of a few bars, so this is enough to find the usual one. */
const FIGHTS: number = 1000;

/**
 * How strong the boss usually is when the fight with this team ends. The game tells the player the same after a fight.
 * It is an average over many fights, never what comes out today.
 */
export async function estimateDay(
  choice: DayChoice,
  team: readonly OwnedPokemon[],
  portions: Portions,
): Promise<ReachedStrength> {
  const boss: DayBoss | undefined = createDayBoss(choice);

  if (boss === undefined) {
    throw new Error(describeUnknownBoss(choice));
  }

  const random: RandomNumbers = new RandomNumbers(SEEDS_OF_ESTIMATE.fights);
  const attackers: Attacker[] = team.map((pokemon: OwnedPokemon) => createAttacker(pokemon, boss));
  const places: number[] = await portions.map(Array(FIGHTS).keys(), () =>
    new DrawnFight(attackers, boss, random).run(),
  );
  const { level, rank }: BossBar = getEntryAt(boss.bars, findMedian(places));

  return { kind: EstimateKind.Strength, level, rank };
}
