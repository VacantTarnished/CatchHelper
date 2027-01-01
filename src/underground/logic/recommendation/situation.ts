import { THEMES } from "../../../game/data/gameData";
import type { Theme } from "../../../game/data/model/interfaces/theme";
import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../game/save/model/interfaces/save";
import type { SentTeam } from "../../../game/save/model/interfaces/sentTeam";
import type { Underground } from "../../../game/save/model/interfaces/underground";
import { logOnce } from "../../../logging/logOnce";
import { describeTraits } from "../../../picks/traits";
import type { FreeSlot } from "../teams/model/interfaces/freeSlot";
import {
  countExpeditionsLeft,
  getAvailablePokemon,
  getFreeSlots,
  getSlotsOfExpeditions,
  getStartFloors,
} from "./availability";
import type { Situation } from "./model/interfaces/situation";
import type { TeamAway } from "./model/interfaces/teamAway";

/** Nothing when teams could leave, but this version of the extension knows none of the themes and has no team to show. */
export function getSituation(save: Save, today: string, highestLootLossPercent: number): Situation | undefined {
  const free: number[] = getFreeSlots(save.underground);
  const slots: FreeSlot[] = getSlotsWithKnownTheme(free, save.underground.nextThemes);
  const teamsAway: TeamAway[] = getTeamsAway(save.underground);
  const left: number = countExpeditionsLeft(save.underground, today);

  if (left > 0 && slots.length < free.length) {
    logOnce("The theme of a free slot is missing or not known, so there is no team for it.");

    if (slots.length === 0 && teamsAway.length === 0) {
      return undefined;
    }
  }

  return {
    pokemon: getAvailablePokemon(save, today),
    slots,
    expeditionsLeft: left,
    startFloors: getStartFloors(save.underground),
    teamsAway,
    highestLootLossPercent,
  };
}

/** Leaves out the slots whose theme is missing or not known. */
function getSlotsWithKnownTheme(slots: readonly number[], nextThemes: ReadonlyMap<number, string>): FreeSlot[] {
  return slots.flatMap((slot: number) => {
    const key: string | undefined = nextThemes.get(slot);
    const theme: Theme | undefined = key === undefined ? undefined : THEMES.get(key);

    return theme === undefined ? [] : [{ slot, theme }];
  });
}

/** Leaves out the expeditions that can't be shown. */
function getTeamsAway(underground: Underground): TeamAway[] {
  const teams: TeamAway[] = [];

  for (const [slot, { sentTeam }] of getSlotsOfExpeditions(underground)) {
    const theme: Theme | undefined = sentTeam && getThemeOf(sentTeam);

    if (sentTeam !== undefined && theme !== undefined) {
      teams.push({ ...sentTeam, slot, theme });
    }
  }

  return teams;
}

function getThemeOf(sentTeam: SentTeam): Theme | undefined {
  const theme: Theme | undefined = THEMES.get(sentTeam.theme);

  if (theme === undefined) {
    logOnce("The theme of an expedition is not known, so there is no team for its slot.");
  }

  return theme;
}

/** What the situation becomes when the player sends these teams and nothing else happens. */
export function getSituationAfterSending(before: Situation, sent: readonly TeamAway[]): Situation {
  const slots: Set<number> = new Set(sent.map(({ slot }: TeamAway) => slot));
  const uids: Set<string> = new Set(sent.flatMap(({ team }: TeamAway) => team.map(({ uid }: OwnedPokemon) => uid)));

  return {
    ...before,
    pokemon: before.pokemon.filter(({ uid }: OwnedPokemon) => !uids.has(uid)),
    slots: before.slots.filter(({ slot }: FreeSlot) => !slots.has(slot)),
    expeditionsLeft: before.expeditionsLeft - sent.length,
    teamsAway: [...before.teamsAway, ...sent],
  };
}

/** A text that is the same exactly when the situation is the same. */
export function describeSituation(situation: Situation): string {
  const { pokemon, slots, expeditionsLeft, startFloors, teamsAway, highestLootLossPercent }: Situation = situation;

  return JSON.stringify([
    expeditionsLeft,
    startFloors,
    highestLootLossPercent,
    slots.map(({ slot, theme }: FreeSlot) => [slot, theme.key]),
    pokemon.map(describePokemon),
    // Their order in the save means nothing.
    teamsAway.map(describeTeamAway).sort(),
  ]);
}

/** Whether only the player's choice is another one, how much loot a later start may cost. */
export function differsOnlyInLootLoss(before: Situation, now: Situation): boolean {
  const { highestLootLossPercent }: Situation = now;

  return (
    before.highestLootLossPercent !== highestLootLossPercent &&
    describeSituation({ ...before, highestLootLossPercent }) === describeSituation(now)
  );
}

function describePokemon(pokemon: OwnedPokemon): string {
  return JSON.stringify([pokemon.uid, describeTraits(pokemon)]);
}

/**
 * The same as long as it is the same expedition. How strong its members are is left out: more shinies of their region would
 * change that, but not a team that has already left.
 */
export function describeTeamAway({ slot, theme, team, startFloor, startedAt }: TeamAway): string {
  return JSON.stringify([slot, theme.key, startFloor, startedAt, team.map(({ uid }: OwnedPokemon) => uid)]);
}
