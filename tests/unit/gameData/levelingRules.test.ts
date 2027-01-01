import { describe, expect, it } from "vitest";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import { readKeysOfExpCandies, readLevelingRules } from "../../../scripts/gameData/leveling/levelingRules";
import type { Chapter } from "../../../src/game/data/leveling/model/interfaces/chapter";
import type { LevelingRules } from "../../../src/game/data/leveling/model/interfaces/levelingRules";

const REGION: string = 'key:"kanto",dex:[1,151],ace:[14,8],economy:1';
const CANDIES: string = '{"candy-big":{xp:1e6,price:5,badges:8},"candy-s":{xp:1e3,price:2,badges:0}}';
const GYM: string = '{kind:"gym",badge:"Rock",leader:x(1)}';
const CHAPTERS: string = [
  `{name:"One",steps:[{kind:"route",species:[...x.ids]},${GYM}]}`,
  `{steps:[{kind:"route"}]}`,
  `{aceUp:3,steps:[${GYM}]}`,
  `{league:!0,ace:50,steps:[{kind:"gym"}]}`,
  `{league:!0,ace:60,capMargin:5,steps:[{kind:"gym",badge:"Master",champion:!0}]}`,
  `{reg:"johto",steps:[{kind:"route"}]}`,
].join();

/** The part of the game's code with all of its settings. */
const SETTINGS_WITH_CANDIES: string = `t.CONFIG={EXP_CANDIES:${CANDIES}}`;

function read(changes: { regions?: string; chapters?: string; doneCap?: number } = {}): LevelingRules {
  const {
    regions = `{${REGION}},{key:"johto",dex:[1,2],ace:[14,8],economy:1,everyCap:!0},{name:"Soon"}`,
    doneCap = 100,
  }: {
    regions?: string;
    doneCap?: number;
  } = changes;
  const paces: string = "PACE:{firstMin:10,lastMin:40,chapters:3},XP_SCALE:3,XP_GROWTH_FROM:10,XP_GROWTH_EXTRA:1";
  const caps: string = `LEVEL_CAP_MARGIN:1,LEAGUE_CAP_MARGIN:3,LEAGUE_DONE_CAP:${doneCap}`;
  const candies: string = `EXP_CANDIES:${CANDIES},EXP_CANDY_MULT:.5,REGION_XP:{johto:1.25}`;

  return readLevelingRules(
    parseScript(
      `t.CONFIG={${paces},${caps},${candies},UNDERGROUND:{RANK_XP:1.5}},` +
        `t.STORY={REGIONS:[${regions}],CHAPTERS:[${changes.chapters ?? CHAPTERS}]}`,
    ),
  );
}

describe("readLevelingRules", () => {
  it("reads what levels cost and what the candies give, the smallest first", () => {
    expect(read()).toMatchObject({
      xpFactor: 3,
      xpFactorPerRank: 1.5,
      xpGrowthFrom: 10,
      xpGrowth: 2 ** (1 / 8),
      xpFactorOfRegions: { johto: 1.25 },
      expCandies: [
        { key: "candy-s", xp: 500, price: 2, badges: 0 },
        { key: "candy-big", xp: 500_000, price: 5, badges: 8 },
      ],
    });
  });

  it("knows the names of the candies, which need a name in the extension", () => {
    expect(readKeysOfExpCandies(parseScript(SETTINGS_WITH_CANDIES))).toEqual(["candy-big", "candy-s"]);
  });

  it("works out the cap of every chapter from the level of its leader", () => {
    const { chapters }: LevelingRules = read();

    expect(chapters.map(({ levelCap }: Chapter) => levelCap)).toEqual([
      // One above the leader, whose level rises with every chapter.
      ...[15, 23, 34],
      // On the way through the league the strongest trainer of it is the limit, which 53 is below.
      53,
      65,
      15,
    ]);
    expect(chapters.map(({ holdsLevel }: Chapter) => holdsLevel)).toEqual([true, false, true, true, true, true]);
    expect(chapters.map(({ givesBadge }: Chapter) => givesBadge)).toEqual([true, false, true, false, true, false]);
    expect(chapters[4]?.championBadges).toEqual(["Master"]);
  });

  it("stops when a region differs in a way that none did before", () => {
    expect(() => read({ regions: `{${REGION}},{${REGION.replace("14", "15")}}` })).toThrow("differ between");
    expect(() => read({ regions: `{${REGION},base:20}` })).toThrow('The region "kanto" has other');
    expect(() => read({ regions: `{${REGION.replace("economy:1", "economy:2")}}` })).toThrow("prices");
    expect(() => read({ doneCap: 120 })).toThrow("no longer the highest level");
  });

  it("stops at a chapter that isn't written out, because the save counts them", () => {
    expect(() => read({ chapters: `...x.more,${CHAPTERS}` })).toThrow("is not understood");
  });
});
