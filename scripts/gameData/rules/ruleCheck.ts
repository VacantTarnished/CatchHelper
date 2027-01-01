import type { AnyNode } from "acorn";
import type { SettingReader } from "../gameCode/model/types/settingReader.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import { LEVELING_FORMULAS } from "../leveling/levelingFormulas.ts";
import { PLACES_OF_RULES, RULES, SETTINGS } from "./checkedRules.ts";
import { FIGHT_FORMULAS } from "./fightFormulas.ts";
import { FIGHT_RULES, PLACES_OF_FIGHT_RULES } from "./fightRules.ts";
import { TIME_SETTINGS } from "./fightTimes.ts";
import { FORMULAS } from "./formulas.ts";
import type { ExpectedSetting } from "./model/types/expectedSetting.ts";
import type { ExpectedValue } from "./model/types/expectedValue.ts";
import { POKEBLOCK_FORMULAS } from "./pokeblockFormulas.ts";
import { TIME_FORMULAS } from "./timeFormulas.ts";
import { TRAINER_FORMULAS } from "./trainerFormulas.ts";
import { WORLD_BOSS_FORMULAS } from "./worldBossFormulas.ts";

/** Stops the script with a list of everything that is different when the game's rules are no longer those of the extension. */
export function checkRules(gameSourceCode: string, game: AnyNode): void {
  const changes: string[] = [...findChangedSettings(game), ...findLostFormulas(gameSourceCode)];

  if (changes.length > 0) {
    throw new Error(`The game has changed its rules: ${changes.join("; ")}.`);
  }
}

function findChangedSettings(game: AnyNode): string[] {
  const readSetting: SettingReader = createSettingReader(game);
  const expectedValues: ExpectedValue[] = [
    ...listExpectedValues(RULES, PLACES_OF_RULES),
    ...listExpectedValues(FIGHT_RULES, PLACES_OF_FIGHT_RULES),
    ...Object.entries(SETTINGS),
    ...Object.entries(TIME_SETTINGS),
  ];

  return expectedValues.flatMap(([place, value]: ExpectedValue) => {
    const expected: string = JSON.stringify(value);
    const found: string = JSON.stringify(readSetting(...place.split(".")));

    return found === expected ? [] : [`${place} was ${expected} and is now ${found}`];
  });
}

function listExpectedValues<Name extends string>(
  rules: Readonly<Record<Name, ExpectedSetting>>,
  places: Readonly<Record<Name, string>>,
): ExpectedValue[] {
  return Object.entries<string>(places).map(([rule, place]: [string, string]) => [place, rules[rule as Name]]);
}

function findLostFormulas(gameSourceCode: string): string[] {
  return Object.entries({
    ...FORMULAS,
    ...FIGHT_FORMULAS,
    ...LEVELING_FORMULAS,
    ...POKEBLOCK_FORMULAS,
    ...TIME_FORMULAS,
    ...TRAINER_FORMULAS,
    ...WORLD_BOSS_FORMULAS,
  })
    .filter(([, formula]: [string, RegExp]) => !formula.test(gameSourceCode))
    .map(([name]: [string, RegExp]) => `the formula for ${name} looks different`);
}
