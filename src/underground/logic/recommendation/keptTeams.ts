import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import { getEntryAt } from "../../../lists/entryAt";
import { describeTraits } from "../../../picks/traits";
import { canSeveralLeave } from "../teams/teams";
import type { Choice } from "./model/interfaces/choice";
import type { Situation } from "./model/interfaces/situation";
import type { TeamAdvice } from "./model/interfaces/teamAdvice";
import type { TeamAway } from "./model/interfaces/teamAway";
import { describeSituation, describeTeamAway, getSituationAfterSending } from "./situation";
import { isRecommendedTeam } from "./teamsAway";

/**
 * The teams that stay in the slots that are still free, when all that happened since they were chosen is that the player sent
 * others of the same choice. Choosing anew for fewer slots could give other teams, although the player did what was
 * recommended. From which floor they were sent has no part in choosing. When a copy went that was meant for another slot, the equal
 * one that stayed takes its place there. Gives nothing when anything else has changed, and when at most one expedition is left:
 * the slots then no longer share the Pokémon, so each gets its own best team, or none at all.
 */
export function getKeptTeams({ situation: before, teams }: Choice, now: Situation): TeamAdvice[] | undefined {
  if (!canSeveralLeave(now.expeditionsLeft)) {
    return undefined;
  }

  const awayBefore: Set<string> = new Set(before.teamsAway.map(describeTeamAway));
  const sent: TeamAway[] = now.teamsAway.filter((team: TeamAway) => !awayBefore.has(describeTeamAway(team)));

  if (sent.length === 0 || !sent.every((team: TeamAway) => isRecommended(team, teams))) {
    return undefined;
  }

  if (describeSituation(getSituationAfterSending(before, sent)) !== describeSituation(now)) {
    return undefined;
  }

  const sentSlots: Set<number> = new Set(sent.map(({ slot }: TeamAway) => slot));
  const followed: TeamAdvice[] = teams.filter(({ slot }: TeamAdvice) => sentSlots.has(slot));
  const kept: TeamAdvice[] = teams.filter(({ slot }: TeamAdvice) => !sentSlots.has(slot));

  return replaceSentCopies(kept, getMembers(sent), getMembers(followed));
}

function isRecommended(team: TeamAway, recommended: readonly TeamAdvice[]): boolean {
  return recommended.some((advice: TeamAdvice) => isRecommendedTeam(team, advice));
}

function getMembers(teams: readonly Pick<TeamAdvice, "team">[]): OwnedPokemon[] {
  return teams.flatMap(({ team }: Pick<TeamAdvice, "team">) => team);
}

/** Every copy that went for another one left that one behind, so there is an equal one for each that is missing now. */
function replaceSentCopies(
  kept: readonly TeamAdvice[],
  sent: readonly OwnedPokemon[],
  recommendedInstead: readonly OwnedPokemon[],
): TeamAdvice[] {
  const sentUids: Set<string> = new Set(sent.map(({ uid }: OwnedPokemon) => uid));
  const leftBehind: OwnedPokemon[] = recommendedInstead.filter(({ uid }: OwnedPokemon) => !sentUids.has(uid));

  return kept.map((advice: TeamAdvice) => {
    if (!advice.team.some(({ uid }: OwnedPokemon) => sentUids.has(uid))) {
      return advice;
    }

    const team: OwnedPokemon[] = advice.team.map((member: OwnedPokemon) =>
      sentUids.has(member.uid) ? takeEqualCopy(leftBehind, member) : member,
    );

    return { ...advice, team };
  });
}

/** Takes it out of the list, so that no two teams get the same one. */
function takeEqualCopy(copies: OwnedPokemon[], original: OwnedPokemon): OwnedPokemon {
  const traits: string = describeTraits(original);
  const place: number = copies.findIndex((copy: OwnedPokemon) => describeTraits(copy) === traits);
  const equalCopy: OwnedPokemon = getEntryAt(copies, place);
  copies.splice(place, 1);

  return equalCopy;
}
