import { getEntryAt } from "../../../lists/entryAt";
import { sortByRating } from "../../../lists/ratedOrder";
import type { Matchup } from "../matchups/matchup";
import type { Combatant } from "./combatant";

/** Whoever is already out stays when another is only a little better. */
const BONUS_FOR_STAYING: number = 0.1;
/** Against several opponents the game holds a weakness to one of them against a Pokémon. */
const GREAT_WEAKNESS: number = 4;
const COST_OF_GREAT_WEAKNESS: number = 1.5;
const WEAKNESS: number = 2;
const COST_OF_WEAKNESS: number = 0.5;

/** The opponents come in their order. Returns how many of them have just come in. */
export function sendOpponents(opponents: readonly Combatant[], places: number): number {
  let free: number = places;
  let sent: number = 0;

  for (const opponent of opponents) {
    const wasFighting: boolean = opponent.fighting;
    opponent.fighting = opponent.isAlive() && free > 0;
    free -= Number(opponent.fighting);
    sent += Number(opponent.fighting && !wasFighting);
  }

  return sent;
}

/** Of the player's team the game always sends those who do best against the opponents that are out. Returns how many have just come in. */
export function sendTeam(team: readonly Combatant[], opponents: readonly Combatant[], places: number): number {
  const living: Combatant[] = team.filter((member: Combatant) => member.isAlive());
  const rivals: Combatant[] = opponents.filter((opponent: Combatant) => opponent.canFight());
  const chosen: readonly Combatant[] = living.length > places ? chooseBest(living, rivals, places) : living;
  let sent: number = 0;

  for (const member of team) {
    if (chosen.includes(member)) {
      sent += Number(!member.fighting);
      member.fighting = true;
    } else {
      member.leave();
    }
  }

  return sent;
}

function chooseBest(living: readonly Combatant[], rivals: readonly Combatant[], places: number): Combatant[] {
  const rated: [Combatant, number][] = living.map((member: Combatant) => [
    member,
    rate(member, rivals) + (member.fighting ? BONUS_FOR_STAYING : 0),
  ]);

  return sortByRating(rated).slice(0, places);
}

function rate(member: Combatant, rivals: readonly Combatant[]): number {
  return rivals.length > 1 ? rateAgainstSeveral(member, rivals) : rateAgainstOne(member, getEntryAt(rivals, 0));
}

/** The logarithm of how much longer it lasts than the opponent does. */
function rateAgainstOne(member: Combatant, rival: Combatant): number {
  return Math.log2(getHitsSurvived(member, rival) / getMatchup(member, rival).getHitsNeeded());
}

function rateAgainstSeveral(member: Combatant, rivals: readonly Combatant[]): number {
  let shareLostPerRound: number = 0;
  let shareTakenPerRound: number = 0;
  let greatestWeakness: number = 0;

  for (const rival of rivals) {
    shareLostPerRound += 1 / getHitsSurvived(member, rival);
    shareTakenPerRound = Math.max(shareTakenPerRound, 1 / getMatchup(member, rival).getHitsNeeded());
    greatestWeakness = Math.max(greatestWeakness, getMatchup(rival, member).getUsualAttack().effect);
  }

  return Math.log2(shareTakenPerRound / shareLostPerRound) - getCostOf(greatestWeakness);
}

function getCostOf(weakness: number): number {
  if (weakness >= GREAT_WEAKNESS) {
    return COST_OF_GREAT_WEAKNESS;
  }

  return weakness >= WEAKNESS ? COST_OF_WEAKNESS : 0;
}

function getHitsSurvived(member: Combatant, rival: Combatant): number {
  return getMatchup(rival, member).getHitsNeeded();
}

function getMatchup(attacker: Combatant, target: Combatant): Matchup {
  return getEntryAt(attacker.matchups, target.place);
}
