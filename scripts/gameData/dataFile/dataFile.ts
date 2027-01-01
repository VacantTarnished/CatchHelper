import type { AnyNode } from "acorn";
import { AttackLists } from "../attacks/attackLists.ts";
import { applyChangedLists } from "../attacks/changedLists.ts";
import type { MoveExceptions } from "../attacks/model/interfaces/moveExceptions.ts";
import { readMoveExceptions } from "../attacks/moveExceptions.ts";
import { readMoveNames } from "../attacks/moveNames.ts";
import { MoveRules } from "../attacks/moveRules.ts";
import { ConditionRules } from "../conditions/conditionRules.ts";
import { parseScript } from "../gameCode/codeSearch.ts";
import type { Language } from "../languages/model/interfaces/language.ts";
import { addLaterForms } from "../pokedex/laterForms.ts";
import { readKeysOfExpCandies } from "../leveling/levelingRules.ts";
import { readEvolutions } from "../pokedex/evolutions.ts";
import type { Evolution } from "../pokedex/model/interfaces/evolution.ts";
import type { PokedexEntry } from "../pokedex/model/interfaces/pokedexEntry.ts";
import { readPokedex } from "../pokedex/pokedex.ts";
import type { Theme } from "../rules/model/interfaces/theme.ts";
import { checkRules } from "../rules/ruleCheck.ts";
import { readThemes } from "../rules/themes.ts";
import { collectLearnedMoves } from "./learnedMoves.ts";
import type { DataFiles } from "./model/interfaces/dataFiles.ts";
import type { LearnedMoves } from "./model/interfaces/learnedMoves.ts";
import { createNamesJson } from "./names.ts";
import { createNumbersJson } from "./numbers.ts";

export function createDataFiles(gameSourceCode: string, languages: readonly Language[]): DataFiles {
  const game: AnyNode = parseScript(gameSourceCode);
  checkRules(gameSourceCode, game);

  const exceptions: MoveExceptions = readMoveExceptions(gameSourceCode, game);
  const pokedex: PokedexEntry[] = addLaterForms(
    applyChangedLists(readPokedex(game), exceptions.changedLists),
    gameSourceCode,
  );
  const themes: Theme[] = readThemes(game);
  const evolutions: Map<number, Evolution> = readEvolutions(game, exceptions.endedEvolutions);
  const conditions: ConditionRules = new ConditionRules(game);
  const moveRules: MoveRules = new MoveRules(game, conditions);
  const learned: LearnedMoves = collectLearnedMoves(
    pokedex,
    new AttackLists(pokedex, evolutions, moveRules, exceptions),
  );
  const moveKeys: string[] = [...learned.attacks.keys(), ...learned.statusMoves.keys()];

  return {
    numbersJson: createNumbersJson(game, pokedex, themes, evolutions, learned, { moveRules, conditions }),
    namesJson: createNamesJson(themes, pokedex, readKeysOfExpCandies(game), readMoveNames(game, moveKeys), languages),
  };
}
