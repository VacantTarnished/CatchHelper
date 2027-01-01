import type { AttackTime } from "../../game/data/bosses/model/interfaces/attackTime";
import type { WorldBossShield } from "../../game/data/bosses/model/interfaces/worldBossShield";
import { WORLD_BOSS } from "../../game/data/bosses/worldBoss";
import { KEPT_APART } from "../../game/data/gameData";
import type { Portions } from "../../pacing/portions";
import { fillTeam } from "../../teams/teamFilling";
import type { ShieldAttacker } from "../model/interfaces/shieldAttacker";
import type { Clash } from "../model/types/clash";

const { teamSize: TEAM_SIZE, favoredTypeFactor: FAVORED_TYPE_FACTOR }: WorldBossShield = WORLD_BOSS.shield;

/**
 * Each one more doubles the choices. The game has only 7 groups and pairs that can clash (2026-12-31).
 * With 12 of them the choice among 900 Pokémon took 0.1 seconds in Node.
 */
const MOST_CLASHES: number = 12;

/**
 * The team that does the most damage to a shield of the world boss, with the strongest first. It is exact: no other team does more, as long
 * as there are no more than `MOST_CLASHES`.
 *
 * The time goes by the strengths alone and the damage also by the favored types, so a favored one isn't always better than a stronger one. But
 * of two favored ones the stronger is always better, and so it is of two others. So for every possible number of favored ones the strongest of
 * both kinds are taken. That holds as long as nobody of one kind keeps somebody of the other out, or a pair apart. So it is done for each choice
 * of whom to leave out for that.
 */
export async function chooseStrongestTeam(
  attackers: readonly ShieldAttacker[],
  portions: Portions,
): Promise<readonly ShieldAttacker[]> {
  const strongestFirst: ShieldAttacker[] = sortStrongestFirst(attackers);
  const choices: ReadonlySet<ShieldAttacker>[] = listChoicesToLeaveOut(findClashes(strongestFirst));
  const teams: (readonly ShieldAttacker[])[] = await portions.map(choices, (leftOut: ReadonlySet<ShieldAttacker>) =>
    chooseWithoutClashes(strongestFirst.filter((attacker: ShieldAttacker) => !leftOut.has(attacker))),
  );

  return sortStrongestFirst(findBest(teams));
}

function sortStrongestFirst(attackers: readonly ShieldAttacker[]): ShieldAttacker[] {
  return attackers.toSorted(
    (one: ShieldAttacker, other: ShieldAttacker) => calculateWeight(other) - calculateWeight(one),
  );
}

/** What one adds to the damage in a second. */
function calculateWeight({ strength, favored }: ShieldAttacker): number {
  return favored ? strength * FAVORED_TYPE_FACTOR : strength;
}

function findClashes(strongestFirst: readonly ShieldAttacker[]): Clash[] {
  const clashes: Clash[] = [...findMixedGroups(strongestFirst), ...findPairsKeptApart(strongestFirst)];

  return clashes.filter((sides: Clash) => sides.every((side: readonly ShieldAttacker[]) => side.length > 0));
}

/** A team holds only one of a group, and some have favored ones and others, such as the Megas. */
function findMixedGroups(strongestFirst: readonly ShieldAttacker[]): Clash[] {
  const groups: Map<string, ShieldAttacker[]> = new Map();

  for (const attacker of strongestFirst) {
    const { group }: ShieldAttacker = attacker;
    const members: ShieldAttacker[] | undefined = groups.get(group);

    if (members === undefined) {
      groups.set(group, [attacker]);
    } else {
      members.push(attacker);
    }
  }

  return [...groups.values()].map((group: ShieldAttacker[]) =>
    toClash(
      group.filter(({ favored }: ShieldAttacker) => favored),
      group.filter(({ favored }: ShieldAttacker) => !favored),
    ),
  );
}

function findPairsKeptApart(strongestFirst: readonly ShieldAttacker[]): Clash[] {
  const getAllOf: (id: number) => ShieldAttacker[] = (id: number) =>
    strongestFirst.filter(({ pokemon }: ShieldAttacker) => pokemon.species.id === id);

  return [...KEPT_APART].flatMap(([id, partners]: [number, ReadonlySet<number>]) =>
    // Each of the two names the other one.
    [...partners]
      .filter((partner: number) => partner > id)
      .map((partner: number) => toClash(getAllOf(id), getAllOf(partner))),
  );
}

function toClash(one: readonly ShieldAttacker[], other: readonly ShieldAttacker[]): Clash {
  return getHighestWeight(one) >= getHighestWeight(other) ? [one, other] : [other, one];
}

function getHighestWeight([strongest]: readonly ShieldAttacker[]): number {
  return strongest === undefined ? 0 : calculateWeight(strongest);
}

/**
 * One side of every clash. The first choice leaves out the weaker side of each, so of equally good teams the one with the stronger counts.
 * Beyond `MOST_CLASHES` only that side is left out, in the clashes about the weakest. The team is still an allowed one then, but
 * a slightly better one can be missed.
 */
function listChoicesToLeaveOut(clashes: readonly Clash[]): ReadonlySet<ShieldAttacker>[] {
  const strongestFirst: Clash[] = clashes.toSorted(
    ([, one]: Clash, [, other]: Clash) => getHighestWeight(other) - getHighestWeight(one),
  );
  const alwaysLeftOut: ShieldAttacker[] = strongestFirst.slice(MOST_CLASHES).flatMap(([, weaker]: Clash) => weaker);
  let choices: ReadonlySet<ShieldAttacker>[] = [new Set(alwaysLeftOut)];

  for (const [stronger, weaker] of strongestFirst.slice(0, MOST_CLASHES)) {
    choices = [weaker, stronger].flatMap((side: readonly ShieldAttacker[]) =>
      choices.map((choice: ReadonlySet<ShieldAttacker>) => new Set([...choice, ...side])),
    );
  }

  return choices;
}

/** For attackers of whom no favored one keeps another one out. */
function chooseWithoutClashes(strongestFirst: readonly ShieldAttacker[]): readonly ShieldAttacker[] {
  const favored: ShieldAttacker[] = fillTeam(
    strongestFirst.filter((attacker: ShieldAttacker) => attacker.favored),
    TEAM_SIZE,
  );
  const others: ShieldAttacker[] = fillTeam(
    strongestFirst.filter((attacker: ShieldAttacker) => !attacker.favored),
    TEAM_SIZE,
  );
  const teams: ShieldAttacker[][] = Array.from({ length: TEAM_SIZE + 1 }, (_: unknown, count: number) => [
    ...favored.slice(0, count),
    ...others.slice(0, TEAM_SIZE - count),
  ]);

  return findBest(teams);
}

/** The first one of those that do the most damage. */
function findBest(teams: readonly (readonly ShieldAttacker[])[]): readonly ShieldAttacker[] {
  let best: readonly ShieldAttacker[] = [];
  let mostDamage: number = 0;

  for (const team of teams) {
    const damage: number = calculateDamage(team);

    if (damage > mostDamage) {
      best = team;
      mostDamage = damage;
    }
  }

  return best;
}

/** Without the luck of the attack, which is the same for every team. */
function calculateDamage(team: readonly ShieldAttacker[]): number {
  const strength: number = team.reduce((sum: number, member: ShieldAttacker) => sum + member.strength, 0);
  const weight: number = team.reduce((sum: number, member: ShieldAttacker) => sum + calculateWeight(member), 0);

  return calculateAttackSeconds(strength) * weight;
}

function calculateAttackSeconds(strength: number): number {
  const { usualSeconds, usualStrength, exponent, fewestSeconds, mostSeconds }: AttackTime = WORLD_BOSS.shield.time;
  const seconds: number = usualSeconds * (strength / usualStrength) ** exponent;

  return Math.min(mostSeconds, Math.max(fewestSeconds, seconds));
}
