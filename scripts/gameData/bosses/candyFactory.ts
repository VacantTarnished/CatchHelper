import type { AnyNode } from "acorn";
import type { CandyFactory } from "../../../src/game/data/bosses/model/interfaces/candyFactory.ts";
import { toList, toNumber, toNumbers } from "../gameCode/checkedConversions.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import type { SettingReader } from "../gameCode/model/types/settingReader.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import type { PokedexEntry } from "../pokedex/model/interfaces/pokedexEntry.ts";

export function readCandyFactory(
  game: AnyNode,
  types: readonly string[],
  ordinary: readonly PokedexEntry[],
): CandyFactory {
  const readNumber: (name: string) => number = createNumberReader(createSettingReader(game));
  const opponentsPerFloor: number = readNumber("SIZE");
  const floorsPerCamp: number = readNumber("CAMP");

  if (readNumber("STEP") !== floorsPerCamp) {
    throw new Error("In the Candy Factory the floors without opponents are no longer those with a camp.");
  }

  return {
    opponentsPerFloor,
    levels: readLevels(createSettingReader(game)("CANDY_RUN", "CURVE")),
    ranksFrom: readNumber("RANK_FROM"),
    floorsPerRank: readNumber("RANK_EVERY"),
    growthPerFloor: readNumber("OVER_AFTER"),
    floorsPerCamp,
    opponents: Object.fromEntries(
      types.map((type: string) => [type, findOpponents(type, ordinary, opponentsPerFloor)]),
    ),
  };
}

function createNumberReader(readSetting: SettingReader): (name: string) => number {
  return (name: string) => toNumber(readSetting("CANDY_RUN", name), `"${name}" of the Candy Factory`);
}

function readLevels(curve: GameValue): number[][] {
  return toList(curve, "the levels of the Candy Factory").map((point: GameValue) =>
    toNumbers(point, "a level of the Candy Factory"),
  );
}

/** With fewer than a floor needs, the game would also send those that can still evolve. */
function findOpponents(type: string, ordinary: readonly PokedexEntry[], fewest: number): number[] {
  const ids: number[] = ordinary
    .filter(({ types }: PokedexEntry) => types.includes(type))
    .map(({ id }: PokedexEntry) => id);

  if (ids.length < fewest) {
    throw new Error(`The Candy Factory has only ${ids.length} opponents of the type "${type}".`);
  }

  return ids;
}
