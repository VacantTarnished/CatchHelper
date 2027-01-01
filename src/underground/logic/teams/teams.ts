import type { Theme } from "../../../game/data/model/interfaces/theme";
import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import type { Portions } from "../../../pacing/portions";
import { sortByUid } from "../../../teams/uidOrder";
import { ThemeOpponents } from "../quickLook/themeOpponents";
import { chooseBestOfSlot, chooseCandidates, sortBestFirst, toCandidate } from "./candidates";
import type { Candidate } from "./model/interfaces/candidate";
import type { Finalist } from "./model/interfaces/finalist";
import type { FreeSlot } from "./model/interfaces/freeSlot";
import type { TeamRecommendation } from "./model/interfaces/teamRecommendation";
import type { Plan } from "./model/types/plan";
import { chooseBestPlan } from "./planTrials";
import { findPlans } from "./teamChoice";

/**
 * With a single expedition left only one of the teams can go.
 * Each slot then has its own best one, and the same Pokémon may be in several of them.
 */
export function canSeveralLeave(expeditionsLeft: number): boolean {
  return expeditionsLeft > 1;
}

/**
 * The only way into how teams are chosen. Every slot gets a team as long as an expedition is left, and only one for which too few
 * Pokémon are left is left out. The work is done in portions, so that the page never stands still. It ends early with an
 * error once nobody waits for the teams any more.
 */
export async function recommendTeams(
  pokemon: readonly OwnedPokemon[],
  slots: readonly FreeSlot[],
  expeditionsLeft: number,
  portions: Portions,
): Promise<TeamRecommendation[]> {
  if (expeditionsLeft === 0) {
    return [];
  }

  const candidates: Candidate[] = await chooseCandidates(pokemon, portions);

  if (canSeveralLeave(expeditionsLeft)) {
    return shareOut(candidates, slots, expeditionsLeft, portions);
  }

  const teams: TeamRecommendation[] = [];

  for (const slot of slots) {
    teams.push(...(await chooseTeams(candidates, [slot], expeditionsLeft, portions)));
  }

  return teams;
}

/**
 * Nobody is in two teams. The slots that go without an expedition today get theirs from those whom the others leave, so that
 * they take nothing from the teams that can go.
 */
async function shareOut(
  candidates: readonly Candidate[],
  slots: readonly FreeSlot[],
  expeditionsLeft: number,
  portions: Portions,
): Promise<TeamRecommendation[]> {
  const teams: TeamRecommendation[] = await chooseTeams(candidates, slots, expeditionsLeft, portions);
  const filled: Set<number> = new Set(teams.map(({ slot }: TeamRecommendation) => slot));
  const emptySlots: FreeSlot[] = slots.filter(({ slot }: FreeSlot) => !filled.has(slot));

  // With fewer teams than could leave, there are too few Pokémon for another one.
  if (emptySlots.length === 0 || teams.length < expeditionsLeft) {
    return teams;
  }

  const taken: Set<OwnedPokemon> = new Set(teams.flatMap(({ team }: TeamRecommendation) => team));
  const left: Candidate[] = candidates.filter(({ pokemon }: Candidate) => !taken.has(pokemon));
  const others: TeamRecommendation[] = await chooseTeams(left, emptySlots, emptySlots.length, portions);

  return [...teams, ...others].sort((one: TeamRecommendation, other: TeamRecommendation) => one.slot - other.slot);
}

/** Gives as many of the slots a team as the limit and the Pokémon allow, and leaves out the others. */
async function chooseTeams(
  candidates: readonly Candidate[],
  slots: readonly FreeSlot[],
  teamLimit: number,
  portions: Portions,
): Promise<TeamRecommendation[]> {
  const opponents: ThemeOpponents[] = [];
  const chosen: Set<Candidate> = new Set();

  for (const { theme } of slots) {
    const slotOpponents: ThemeOpponents = await ThemeOpponents.get(theme, portions);
    const best: Candidate[] = await chooseBestOfSlot(candidates, slotOpponents, slots.length, portions);
    opponents.push(slotOpponents);
    best.forEach((candidate: Candidate) => chosen.add(candidate));
  }

  const finalists: Finalist[] = await portions.map(chosen, ({ pokemon, group, fighter }: Candidate) => ({
    pokemon,
    fighter,
    group,
    wins: opponents.map((slotOpponents: ThemeOpponents) => slotOpponents.calculateWins(fighter)),
  }));
  const weights: Float64Array[] = opponents.map((slotOpponents: ThemeOpponents) => slotOpponents.weights);
  const plans: Plan[] = await findPlans(finalists, weights, teamLimit, portions);
  const plan: Plan = await chooseBestPlan(plans, slots, portions);

  return slots
    .map((slot: FreeSlot, index: number) => ({
      ...slot,
      team: (plan[index] ?? []).map((member: Finalist) => member.pokemon),
    }))
    .filter(({ team }: TeamRecommendation) => team.length > 0);
}

/** Puts a team that the player has sent into the order in which it would be recommended. */
export async function sortSentTeam(
  team: readonly OwnedPokemon[],
  theme: Theme,
  portions: Portions,
): Promise<OwnedPokemon[]> {
  const opponents: ThemeOpponents = await ThemeOpponents.get(theme, portions);
  const strongestFirst: Candidate[] = await sortBestFirst(sortByUid(team.map(toCandidate)), opponents, portions);

  return strongestFirst.map(({ pokemon }: Candidate) => pokemon);
}
