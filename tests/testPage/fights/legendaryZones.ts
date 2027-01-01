import type { DummyFight } from "./model/interfaces/dummyFight.ts";
import { createMapSheet, createPopupHead } from "./sheets.ts";

const TEAM_SIZE: number = 6;
const MEWTWO: number = 150;
const DEOXYS: number = 386;
const ATTACK_DEOXYS: number = 38601;
const HOOPA: number = 720;
const UNKNOWN: number = 99999;

/** The legendaries on the game's map, as the game marks them. */
export const LEGENDARY_ZONES: Readonly<Record<string, DummyFight>> = {
  zone: createZone("Mewtwo in its zone", MEWTWO),
  zoneForm: createZone("Deoxys in its zone, in its Attack Forme", DEOXYS, { bossId: ATTACK_DEOXYS }),
  elite1: createZone("Mewtwo, Elite I", MEWTWO, { attributes: 'data-lz-tier="1"' }),
  elite5: createZone("Mewtwo, Elite V", MEWTWO, { attributes: 'data-lz-tier="5"' }),
  eliteHoopa: createZone("Hoopa, Elite I", HOOPA, { attributes: 'data-lz-tier="1"' }),
  shinyElite: createZone("Shiny Mewtwo, Elite", MEWTWO, {
    attributes: 'data-lz-tier="5" data-lz-chroma="1"',
  }),
  unknownZone: createZone("A zone that is not in the data (no row)", UNKNOWN),
};

function createZone(
  label: string,
  zoneId: number,
  { bossId = zoneId, attributes = "" }: { bossId?: number; attributes?: string } = {},
): DummyFight {
  return {
    label,
    screen: "map",
    sheet: createMapSheet({
      title: label,
      className: attributes === "" ? "" : "lz-elite",
      attributes: `data-lz-team="${zoneId}" ${attributes}`,
    }),
    popupHead: createPopupHead(label, bossId),
    size: TEAM_SIZE,
    teamKey: `zone:${zoneId}`,
  };
}
