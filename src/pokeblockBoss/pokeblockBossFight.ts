import type { TeamEstimate } from "../estimates/model/types/teamEstimate";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../game/save/model/interfaces/fightSave";
import type { ShownPicture } from "../game/screens/model/interfaces/shownPicture";
import { readPictureAddress } from "../game/screens/pictureAddress";
import { logOnce } from "../logging/logOnce";
import type { Portions } from "../pacing/portions";
import { createFightId } from "../teamRow/fightId";
import type { OpenFight } from "../teamRow/model/interfaces/openFight";
import type { DayChoice } from "./model/interfaces/dayChoice";

/** The page of the Pokéblock Boss, which is open behind the popup. The game takes it away with every other page of the raids. */
const PAGE_SELECTOR: string = "#screen-raid.active #bloc-root";
/** Only the address of this picture says which Pokémon the boss is. */
const BOSS_SELECTOR: string = ".bb-boss img";
/** The taste of the day, in the head of the popup. */
const TASTE_SELECTOR: string = ".evt-leg img";
const ITEM_ADDRESS: RegExp = /(?:^|\/)assets\/items\/([a-z-]+)\.[a-z]+(?:\?|$)/;
const MOST_MEMBERS: number = 10;

/** The popup is open for the Pokéblock Boss of the day. */
export function findPokeblockBossFight(head: Element): OpenFight | undefined {
  const bossPage: Element | null = document.querySelector(PAGE_SELECTOR);

  if (bossPage === null) {
    return undefined;
  }

  const boss: ShownPicture | undefined = readPictureAddress(getAddress(bossPage, BOSS_SELECTOR));
  const item: string | undefined = ITEM_ADDRESS.exec(getAddress(head, TASTE_SELECTOR) ?? "")?.[1];

  if (boss === undefined || item === undefined) {
    logOnce("The game doesn't show the Pokéblock Boss or its taste as it used to, so there is no team for it.");

    return undefined;
  }

  const choice: DayChoice = { bossId: boss.id, item };

  return {
    id: createFightId("pokeblockBoss", choice),
    places: MOST_MEMBERS,
    findTeam: async (save: FightSave, portions: Portions, onSearch: () => void): Promise<readonly OwnedPokemon[]> => {
      const { findDayTeam }: typeof import("./logic/dayTeam") = await import("./logic/dayTeam");

      return findDayTeam(choice, save, portions, onSearch);
    },
    estimateTeam: async (_: FightSave, team: readonly OwnedPokemon[], portions: Portions): Promise<TeamEstimate> => {
      const { estimateDay }: typeof import("./logic/dayEstimate") = await import("./logic/dayEstimate");

      return estimateDay(choice, team, portions);
    },
  };
}

function getAddress(part: Element, pictureSelector: string): string | null | undefined {
  return part.querySelector(pictureSelector)?.getAttribute("src");
}
