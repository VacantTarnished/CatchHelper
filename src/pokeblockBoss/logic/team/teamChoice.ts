import { POKEBLOCK_FIGHT } from "../../../game/data/bosses/pokeblockFight";
import { sortByRating } from "../../../lists/ratedOrder";
import type { Portions } from "../../../pacing/portions";
import { fillTeam, mayJoin } from "../../../teams/teamFilling";
import { sortByUid } from "../../../teams/uidOrder";
import type { Attacker } from "../attackers/model/interfaces/attacker";
import type { DayBoss } from "../boss/model/interfaces/dayBoss";
import { calculateProgress } from "../fight/expectedFight";

/** Who could come into the team in exchange for another. Twice as many made no team better in our trials. */
const MOST_CHOICES: number = 40;

/** The team that gets furthest on average, the best Pokémon first. It has fewer than ten only when no more may stand together. */
export async function chooseTeam(
  attackers: readonly Attacker[],
  boss: DayBoss,
  portions: Portions,
): Promise<Attacker[]> {
  const bestFirst: Attacker[] = keepBestOfGroups(await sortByStrength(attackers, boss, portions));
  const team: readonly Attacker[] = await improve(
    fillTeam(bestFirst, POKEBLOCK_FIGHT.teamSize),
    bestFirst.slice(0, MOST_CHOICES),
    boss,
    portions,
  );

  // The earlier a Pokémon stands in the team, the earlier the game lets it use its first special attack.
  return bestFirst.filter((attacker: Attacker) => team.includes(attacker));
}

/** How good one is shows in a team of nothing but its likes: what it deals counts as much as how long it stands. */
async function sortByStrength(attackers: readonly Attacker[], boss: DayBoss, portions: Portions): Promise<Attacker[]> {
  // The order of the save says nothing, and two equally good ones have to come in the same order every time.
  const rated: [Attacker, number][] = await portions.map(
    sortByUid(attackers),
    (attacker: Attacker): [Attacker, number] => [
      attacker,
      calculateProgress(
        Array.from({ length: POKEBLOCK_FIGHT.teamSize }, () => attacker),
        boss,
      ),
    ],
  );

  return sortByRating(rated);
}

/** Only one of a group can come along, so the others never have to be looked at. */
function keepBestOfGroups(bestFirst: readonly Attacker[]): Attacker[] {
  const groups: Set<string> = new Set();

  return bestFirst.filter(({ group }: Attacker) => {
    const isFirst: boolean = !groups.has(group);
    groups.add(group);

    return isFirst;
  });
}

/** Exchanges one member after the other as long as that gets the team further. Every exchange does, so it comes to an end. */
async function improve(
  start: readonly Attacker[],
  choices: readonly Attacker[],
  boss: DayBoss,
  portions: Portions,
): Promise<readonly Attacker[]> {
  let team: readonly Attacker[] = start;
  let progress: number = calculateProgress(team, boss);
  let improved: boolean = true;

  while (improved) {
    improved = false;

    for (const changed of listExchanges(team, choices)) {
      const changedProgress: number = calculateProgress(changed, boss);
      await portions.pauseWhenDue();

      if (changedProgress > progress) {
        team = changed;
        progress = changedProgress;
        improved = true;
      }
    }
  }

  return team;
}

/** All teams that differ from this one in a single member. */
function listExchanges(team: readonly Attacker[], choices: readonly Attacker[]): Attacker[][] {
  return team.flatMap((leaving: Attacker, place: number) => {
    const others: Attacker[] = team.filter((member: Attacker) => member !== leaving);

    return choices
      .filter((choice: Attacker) => choice !== leaving && mayJoin(choice, others))
      .map((choice: Attacker) => team.with(place, choice));
  });
}
