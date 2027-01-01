import { describe, expect, it } from "vitest";
import { readEliteLeagues } from "../../../scripts/gameData/bosses/eliteLeagues";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import type { EliteLeague } from "../../../src/game/data/bosses/model/interfaces/eliteLeague";

const REST: string = '{kind:"heal",name:"Center"}';

function readLeagues(chapters: string): EliteLeague[] {
  return readEliteLeagues(parseScript(`e.STORY={CHAPTERS:[${chapters}],PLACES:{}}`));
}

describe("readEliteLeagues", () => {
  it("reads the trainers of every region in their order, and passes over what the game works out", () => {
    const leagues: EliteLeague[] = readLeagues(
      [
        '{name:"Way",steps:[{kind:"gym",team:[[1,20]]}]}',
        `{league:!0,steps:[${REST},{kind:"gym",name:x(1),power:.4,team:[[2,50],[3,52]]}]}`,
        `{league:!0,reg:"johto",steps:[${REST},{kind:"gym",team:[[4,50]]}]}`,
        `{league:!0,steps:[${REST},{kind:"gym",power:1.2,team:[[5,60]],champion:!0}]}`,
      ].join(),
    );

    expect(leagues).toEqual([
      {
        region: "kanto",
        trainers: [
          { power: 0.4, teams: [[2, 3]] },
          { power: 1.2, teams: [[5]] },
        ],
      },
      { region: "johto", trainers: [{ power: 1, teams: [[4]] }] },
    ]);
  });

  it("reads both teams of a trainer who has another one at night", () => {
    const [league]: EliteLeague[] = readLeagues(
      `{league:!0,steps:[${REST},{kind:"gym",power:1,team:[[2,50]],atNight:{team:[[3,50]]}}]}`,
    );

    expect(league?.trainers[0]?.teams).toEqual([[2], [3]]);
  });

  it("stops when there is no league, no rest before a trainer, or a fight of another kind", () => {
    expect(() => readLeagues('{name:"Way",steps:[]}')).toThrow("no league");
    expect(() => readLeagues('{league:!0,steps:[{kind:"gym",team:[[2,50]]}]}')).toThrow("no rest");
    expect(() => readLeagues(`{league:!0,steps:[${REST},{kind:"gym",team:[[2,50]],double:!0}]}`)).toThrow(
      "in a way that none did before",
    );
  });
});
