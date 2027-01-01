import { logOnce } from "../logging/logOnce";
import { openBossFight } from "../teamRow/bossFight";
import type { BossFight } from "../teamRow/model/interfaces/bossFight";
import type { OpenFight } from "../teamRow/model/interfaces/openFight";
import { readBossId, showsBoss } from "../teamRow/popupBoss";
import type { OpenRaid } from "./model/interfaces/openRaid";

/** Nothing when no sheet with such a button is open, or when the popup is open for no boss. */
export function findOpenRaid(head: Element, buttonSelector: string): OpenRaid | undefined {
  const button: HTMLElement | null = document.querySelector<HTMLElement>(buttonSelector);

  if (button === null || !showsBoss(head)) {
    return undefined;
  }

  const bossId: number | undefined = readBossId(head);

  if (bossId === undefined) {
    logOnce("The game shows the boss of a Mega Raid in another way, so there is no recommended team for it.");
    return undefined;
  }

  return { button, bossId };
}

export function openRaidFight(fight: Omit<BossFight, "unknownFight">, bossId: number): OpenFight {
  return openBossFight({
    ...fight,
    unknownFight: `The game's data doesn't know the Mega Raid against ${bossId}, so there is no team for it.`,
  });
}
