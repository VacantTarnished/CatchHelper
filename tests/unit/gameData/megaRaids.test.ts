import type { AnyNode } from "acorn";
import { describe, expect, it } from "vitest";
import { readChapterMegaRaids } from "../../../scripts/gameData/bosses/chapterMegaRaids";
import { readLegendaryMegaRaids } from "../../../scripts/gameData/bosses/legendaryMegaRaids";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import type { ChapterMegaRaids } from "../../../src/game/data/bosses/model/interfaces/chapterMegaRaids";
import type { LegendaryMegaRaid } from "../../../src/game/data/bosses/model/interfaces/legendaryMegaRaid";

const TYPES: readonly string[] = ["fire", "water", "psychic"];
const FIRE: number = 0;
const WATER: number = 1;
const PSYCHIC: number = 2;
const SETTINGS: string =
  "t.CONFIG={WEATHER:{TYPES:{rain:{damage:{water:1.1,fire:.9}},psyche:{damage:{psychic:1.1}}}},ELITE:{CHROMA:{ON:!0,STAT:.25}},SHINY_STAT_BONUS:.5}";

function parseChapterRaids(declarations: string): AnyNode {
  return parseScript(
    `${SETTINGS};e.MegaChapters=function(){const g=()=>t.Game,${declarations};let w=null;return{RAIDS:l}}()`,
  );
}

function readChapterRaids(raids: string): ChapterMegaRaids {
  return readChapterMegaRaids(parseChapterRaids(`l=${raids}`), TYPES);
}

/** Like in the game, where the lists have other names inside of their part. */
function readLegendaryRaids(zones: string, eliteFactors: string, shinyFactors: string): LegendaryMegaRaid[] {
  const code: string = `${SETTINGS};(function(){const a=${zones},b=${eliteFactors},c=${shinyFactors};e.LegendZones={MEGA_ZONES:a,ELITE_ADJ:b,ELITE_CHROMA:c}})()`;

  return readLegendaryMegaRaids(parseScript(code), TYPES);
}

describe("readChapterMegaRaids", () => {
  it("reads each boss with its strength, its region and what its weather does", () => {
    const raids: string =
      '[{key:"stone",mega:70801,reg:"kanto",chapter:"X",at:["Y"],when:"rain",power:.5,hp:7},{key:"other",mega:74481,reg:"kalos",at:["Z"],shiny:!0,gem:1}]';

    expect(readChapterRaids(raids)).toEqual({
      shinyStatFactor: 1.5,
      raids: [
        {
          bossId: 70801,
          region: "kanto",
          hitPoints: 7,
          power: 0.5,
          typeFactors: [
            [WATER, 1.1],
            [FIRE, 0.9],
          ],
        },
        { bossId: 74481, region: "kalos", hitPoints: undefined, power: undefined, typeFactors: [] },
      ],
    });
  });

  it("stops when it can't tell the list of the raids, or a raid has something of another kind", () => {
    const raid: string = '[{mega:70801,reg:"kanto"}]';

    expect(() => readChapterMegaRaids(parseChapterRaids("l=[1,2]"), TYPES)).toThrow("found 0");
    expect(() => readChapterMegaRaids(parseChapterRaids(`l=${raid},m=${raid}`), TYPES)).toThrow("found 2");
    expect(() => readChapterRaids('[{mega:70801,reg:"kanto",hp:"7"}]')).toThrow(
      "the hit points of the Mega Raid 70801",
    );
    expect(() => readChapterRaids("[{mega:70801}]")).toThrow("the region of the Mega Raid 70801");
    expect(() => readChapterRaids('[{mega:70801,reg:"kanto",when:"hail"}]')).toThrow("hail");
  });
});

describe("readLegendaryMegaRaids", () => {
  const zone: string =
    '{mega:!0,zone:"X",id:71501,base:150,region:"kalos",level:100,weather:"psyche",weatherDamage:{psychic:2},burst:"psystrike",tips:[1],hp:3,power:.9}';
  const tiers: string = "[[.5,2],[.5,3],[.5,4],[.5,5],[2,6]]";

  it("reads how strong the boss is in every tier, and as a shiny, which is measured by the last one", () => {
    expect(readLegendaryRaids(`[${zone}]`, `{71501:${tiers}}`, "{71501:[.5,.25]}")).toEqual([
      {
        bossId: 71501,
        region: "kalos",
        counterMove: undefined,
        burstMove: "psystrike",
        typeFactors: [[PSYCHIC, 2]],
        tiers: [
          { hitPoints: 1.35, power: 2 },
          { hitPoints: 1.35, power: 3 },
          { hitPoints: 1.35, power: 4 },
          { hitPoints: 1.35, power: 5 },
          { hitPoints: 5.4, power: 6 },
        ],
        shinyBoss: { hitPoints: 2.7, power: 1.5, statFactor: 1.25 },
      },
    ]);
  });

  it("gives a boss the usual strength when the game lists none", () => {
    const [raid]: LegendaryMegaRaid[] = readLegendaryRaids(`[${zone}]`, "{}", "{}");

    expect(raid?.tiers).toEqual(Array.from({ length: 5 }, () => ({ hitPoints: 2.7, power: 1 })));
    expect(raid?.shinyBoss).toEqual({ hitPoints: 2.7, power: 1, statFactor: 1.25 });
  });

  it("stops when a boss has no Elite, or its strength is of another kind", () => {
    const withoutElite: string = zone.replace("mega:!0", "noElite:!0");

    expect(() => readLegendaryRaids(`[${withoutElite}]`, "{}", "{}")).toThrow("the Legendary Mega Raid 71501");
    expect(() => readLegendaryRaids(`[${zone}]`, "{}", '{71501:["a",1]}')).toThrow("the shiny Elite of 71501");
    expect(() => readLegendaryRaids(`[${zone}]`, "{}", "{71501:[1]}")).toThrow("the power of the shiny Elite of 71501");
  });
});
