import type { FightRunner } from "../bossFights/model/interfaces/fightRunner";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../game/save/model/interfaces/fightSave";
import type { ShownPicture } from "../game/screens/model/interfaces/shownPicture";
import { readPictureAddress } from "../game/screens/pictureAddress";
import { logOnce } from "../logging/logOnce";
import type { Portions } from "../pacing/portions";
import type { Settings } from "../settings/model/interfaces/settings";
import { createFightId } from "../teamRow/fightId";
import type { ImprovementAdvice } from "../teamRow/model/interfaces/improvementAdvice";
import type { OpenFight } from "../teamRow/model/interfaces/openFight";
import { readBossId, showsBoss } from "../teamRow/popupBoss";
import type { ShinyRaidChoice } from "./model/interfaces/shinyRaidChoice";

/**
 * The sheets of the raids of the day, one for each region, behind the popup. The game also shows raids that the player can't enter yet, and
 * keeps secret who waits there, so those are left alone.
 */
const SHEET_SELECTOR: string = "#screen-raid.active #chroma-root .rc-det[data-rc]:not(.lock)";
/** Only the address of the picture says who the boss is. */
const PICTURE_SELECTOR: string = ".rc-hero .faces img";
const WEATHER_SELECTOR: string = ".mp-chips [data-cond]";
/** Of the six places, only these are for the player's own. */
const OWN_MEMBERS: number = 2;

/** The popup is open for the shiny raid of a region. */
export function findShinyRaidFight(head: Element): OpenFight | undefined {
  const choice: ShinyRaidChoice | undefined = showsBoss(head) ? findChoice(readBossId(head)) : undefined;

  return (
    choice && {
      id: createFightId("shinyRaid", choice),
      places: OWN_MEMBERS,
      lentHavePlaces: true,
      findTeam: async (
        save: FightSave,
        portions: Portions,
        onSearch: () => void,
        { fastestTeam }: Settings,
        fights: FightRunner,
      ): Promise<readonly OwnedPokemon[]> => {
        const { findShinyRaidTeam }: typeof import("./logic/shinyRaidTeam") = await import("./logic/shinyRaidTeam");

        return findShinyRaidTeam(choice, save, fastestTeam, portions, fights, onSearch);
      },
      findImprovements: async (
        save: FightSave,
        team: readonly OwnedPokemon[],
        portions: Portions,
        fights: FightRunner,
      ): Promise<ImprovementAdvice> => {
        const { findShinyRaidImprovements }: typeof import("./logic/shinyRaidTeam") =
          await import("./logic/shinyRaidTeam");

        return { improvements: await findShinyRaidImprovements(choice, save, team, portions, fights) };
      },
    }
  );
}

/** Nothing when no sheet has this boss. */
function findChoice(bossId: number | undefined): ShinyRaidChoice | undefined {
  const sheets: HTMLElement[] = [...document.querySelectorAll<HTMLElement>(SHEET_SELECTOR)];
  const bossesOfSheets: (number | undefined)[] = sheets.map(readBossIdOfSheet);
  const sheet: HTMLElement | undefined = sheets[bossesOfSheets.indexOf(bossId)];

  if (bossId !== undefined && sheet !== undefined) {
    return readChoice(sheet, bossId);
  }

  // Sheets that name other bosses are normal: the popup is then open for another fight on the same screen.
  if (sheets.length > 0 && [bossId, ...bossesOfSheets].includes(undefined)) {
    logOnce("The game shows the boss of a shiny raid in another way, so there is no recommended team for it.");
  }

  return undefined;
}

function readBossIdOfSheet(sheet: HTMLElement): number | undefined {
  const address: string | null | undefined = sheet.querySelector(PICTURE_SELECTOR)?.getAttribute("src");
  const picture: ShownPicture | undefined = readPictureAddress(address);

  return picture?.shiny === true ? picture.id : undefined;
}

function readChoice(sheet: HTMLElement, bossId: number): ShinyRaidChoice {
  return {
    region: sheet.dataset["rc"] ?? "",
    bossId,
    weather: sheet.querySelector<HTMLElement>(WEATHER_SELECTOR)?.dataset["cond"],
  };
}
