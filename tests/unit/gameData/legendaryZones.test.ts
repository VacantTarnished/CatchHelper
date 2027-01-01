import { describe, expect, it } from "vitest";
import { readLegendaryZones } from "../../../scripts/gameData/bosses/legendaryZones";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import type { LegendaryZone } from "../../../src/game/data/bosses/model/interfaces/legendaryZone";

const TYPES: readonly string[] = ["fire", "water", "ghost"];
const FIRE: number = 0;
const WATER: number = 1;
const GHOST: number = 2;
const SETTINGS: string =
  "t.CONFIG={WEATHER:{TYPES:{rain:{damage:{water:1.1,fire:.9}},snow:{encounters:{ice:2}}}},NIGHT_DAMAGE:{ghost:1.1},ELITE:{CHROMA:{STAT:.5}}}";
const ELITE: string = "{10:[[1,2],[1,2],[1,2],[1,2],[.5,3]]}";
const SHINY_ELITE: string = "{10:[2,.5]}";

/** Like in the game, where the lists have other names inside of their part, and how a zone is opened is worked out by code. */
function readZones(zones: string, roaming: string = "[]"): LegendaryZone[] {
  const code: string = `${SETTINGS};(function(){const a=${zones},b=${roaming},c=${ELITE},d=${SHINY_ELITE};e.LegendZones={ZONES:a,ROAM_ZONES:b,ELITE_ADJ:c,ELITE_CHROMA:d}})()`;

  return readLegendaryZones(parseScript(code), TYPES);
}

describe("readLegendaryZones", () => {
  it("reads how strong the boss is, in its zone and in every Elite tier", () => {
    const [zone]: LegendaryZone[] = readZones(
      '[{id:10,region:"kanto",level:100,hp:9,power:.3,weather:null,burst:"blizzard",...x("seal"),cond:{text:t.wait()}}]',
    );

    expect(zone).toEqual({
      id: 10,
      region: "kanto",
      level: 100,
      counterMove: undefined,
      burstMove: "blizzard",
      typeFactors: [],
      bosses: [
        {
          id: 10,
          hitPoints: 9,
          power: 0.3,
          eliteTiers: [
            { hitPoints: 2.7, power: 2 },
            { hitPoints: 2.7, power: 2 },
            { hitPoints: 2.7, power: 2 },
            { hitPoints: 2.7, power: 2 },
            { hitPoints: 1.35, power: 3 },
          ],
          shinyElite: { hitPoints: 2.7, power: 1.5, statFactor: 1.5 },
        },
      ],
    });
  });

  it("reads each form with a strength of its own, and gives the others that of the zone", () => {
    const [zone]: LegendaryZone[] = readZones(
      '[{id:10,region:"kanto",level:100,hp:9,power:.3,forms:[10,1001],formKnobs:{1001:{hp:4,power:1}}}]',
    );

    expect(zone?.bosses).toMatchObject([
      { id: 10, hitPoints: 9, power: 0.3 },
      { id: 1001, hitPoints: 4, power: 1 },
    ]);
  });

  it("gives an Elite its usual strength when the game lists none, and leaves it out where the game has no Elite", () => {
    const [usual, without]: LegendaryZone[] = readZones(
      '[{id:20,region:"kanto",level:100,hp:9,power:.3},{id:21,region:"kanto",level:100,hp:9,power:.3,noElite:!0}]',
    );

    expect(usual?.bosses[0]?.eliteTiers).toEqual(Array.from({ length: 5 }, () => ({ hitPoints: 2.7, power: 1 })));
    expect(usual?.bosses[0]?.shinyElite).toEqual({ hitPoints: 2.7, power: 1, statFactor: 1.5 });
    expect(without?.bosses[0]?.eliteTiers).toBeUndefined();
    expect(without?.bosses[0]?.shinyElite).toBeUndefined();
  });

  it("gives a legendary that is only shiny as an Elite the strength of its other form", () => {
    const [zone]: LegendaryZone[] = readZones(
      '[{id:21,region:"kanto",level:100,hp:9,power:.3,noElite:!0,chromaOf:10}]',
    );

    expect(zone?.bosses[0]?.eliteTiers).toBeUndefined();
    expect(zone?.bosses[0]?.shinyElite).toEqual({ hitPoints: 2.7, power: 1.5, statFactor: 1.5 });
  });

  it("reads zones that a map makes, and those that are only an Elite", () => {
    const zones: LegendaryZone[] = readZones(
      '[...[["a",3]].map(([name,hp],place)=>({id:30+place,region:"unova",level:100,hp,power:1,cond:q(name)}))]',
      '[{id:40,region:"johto",level:100,hp:10,power:.6}]',
    );

    expect(zones.map(({ id, region }: LegendaryZone) => [id, region])).toEqual([
      [30, "unova"],
      [40, "johto"],
    ]);
  });

  it.each([
    {
      place: 'weather:"rain"',
      factors: [
        [WATER, 1.1],
        [FIRE, 0.9],
      ],
    },
    { place: 'weather:"snow"', factors: [] },
    { place: 'weather:"rain",weatherDamage:{fire:2}', factors: [[FIRE, 2]] },
    { place: "weather:null,night:!0", factors: [[GHOST, 1.1]] },
    { place: 'weather:null,when:"night"', factors: [[GHOST, 1.1]] },
    { place: "weather:null,moon:[4]", factors: [[GHOST, 1.1]] },
    { place: 'weather:null,when:"day"', factors: [] },
  ])("reads what $place does to the damage", ({ place, factors }: { place: string; factors: number[][] }) => {
    const [zone]: LegendaryZone[] = readZones(`[{id:10,region:"kanto",level:100,hp:9,power:.3,${place}}]`);

    expect(zone?.typeFactors).toEqual(factors);
  });

  it("stops when a zone has no strength, or one of a kind that it doesn't know", () => {
    expect(() => readZones('[{id:10,region:"kanto",level:100,power:.3}]')).toThrow("the hit points of 10");
    expect(() => readZones('[{id:10,region:"kanto",level:100,hp:9,power:.3,elite:{1:{hp:3}}}]')).toThrow("Zone 10");
    expect(() => readZones('[{id:10,region:"kanto",level:100,hp:9,power:.3,weather:"hail"}]')).toThrow("hail");
  });
});
