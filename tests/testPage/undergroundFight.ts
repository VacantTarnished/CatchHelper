import { startExpedition } from "./expeditionActions.ts";
import { chooseFloor, drawFloorMenu } from "./floorMenu.ts";
import { getTeamLabel, getTeamTitle } from "./gameTexts.ts";
import type { PopupFight } from "./model/interfaces/popupFight.ts";
import { TEAM_SIZE } from "./saves/madeUpSaves.ts";
import type { SavedPokemon } from "./saves/model/interfaces/savedPokemon.ts";
import { getFreePokemon, getLanguage, getPickedElsewhere, getThemeName, picked, save, storeSave } from "./state.ts";

/** For each slot. The first logbook is so full that it scrolls. */
const LOGGED_TEAMS: readonly number[] = [6, 1, 0, 3];

/** What the game's popup is opened with for one slot of the Underground. */
export function createUndergroundFight(slot: number, onChange: () => void): PopupFight {
  return {
    head: `<span class="evt-leg ug-leg"></span><h2>${getTeamTitle(slot, getLanguage())}</h2>
      <span class="evt-meta"><span class="ug-theme">${getThemeName(save.under.next[slot] ?? "")}</span></span>`,
    size: TEAM_SIZE,
    team: picked[slot] ?? [],
    getChoices: getFreePokemon,
    getLocked: () => labelWithTeam(getPickedElsewhere(slot)),
    loggedTeams: makeUpLoggedTeams(LOGGED_TEAMS[slot] ?? 0),
    onChange: (): void => {
      storeSave();
      onChange();
    },
    drawSide: (): string => drawFloorMenu(slot),
    onSideChange: (menu: HTMLSelectElement): void => {
      chooseFloor(menu);
      onChange();
    },
    start: (): void => {
      startExpedition(slot);
      onChange();
    },
  };
}

function labelWithTeam(slots: ReadonlyMap<SavedPokemon, number>): Map<SavedPokemon, string> {
  return new Map(
    [...slots].map(([pokemon, slot]: [SavedPokemon, number]) => [pokemon, getTeamLabel(slot, getLanguage())]),
  );
}

function makeUpLoggedTeams(count: number): SavedPokemon[][] {
  const teams: SavedPokemon[][] = Array.from({ length: count }, (_: unknown, index: number) =>
    save.mons.slice(index * TEAM_SIZE, (index + 1) * TEAM_SIZE),
  );

  return teams.filter((team: SavedPokemon[]) => team.length === TEAM_SIZE);
}
