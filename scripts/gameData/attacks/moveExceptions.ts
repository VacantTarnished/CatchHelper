import type { AnyNode } from "acorn";
import { toFields, toNumber, toNumbers, toTexts } from "../gameCode/checkedConversions.ts";
import { toCodePattern } from "../gameCode/codePattern.ts";
import { findDeclaredValue, findFunctionAround } from "../gameCode/codeSearch.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import { readValue } from "../gameCode/valueReader.ts";
import type { LearnedMove } from "../pokedex/model/types/learnedMove.ts";
import { getLearnedMoves } from "../pokedex/pokedexValues.ts";
import { findChangedLists } from "./changedLists.ts";
import { createChangeError } from "./changeError.ts";
import type { MoveExceptions } from "./model/interfaces/moveExceptions.ts";
import type { TableUse } from "./model/types/tableUse.ts";

/** Where the game puts the finished list of a Pokémon's moves together. */
const PLACE_OF_LISTS: RegExp = toCodePattern('Object.defineProperty(@pokemon,"learnAll"');

// The tables stand between the game's code, under names that change with every build. So each is found by how it is used, and
// when the game uses one differently, it isn't found and the script stops. In every pattern `@table` is the name of its table.
const USES: Record<TableUse, RegExp> = {
  endedEvolutions: toCodePattern(
    "[@id,@ended]of Object.entries(@table)){const @left=(@game.EVOLUTIONS[@id]||[]).filter(@way=>!@ended.includes(@way.to));" +
      "@left.length?@game.EVOLUTIONS[@id]=@left:delete @game.EVOLUTIONS[@id]}",
  ),
  addedMoves: toCodePattern(
    "[@id,@moves]of Object.entries(@table))@byId[@id]&&(@byId[@id].learn=[...@byId[@id].learn,...@moves.filter(",
  ),
  leftOut: toCodePattern("=@pokemon.learn.filter(@move=>!@table[@pokemon.id]?.includes(@move[1]))"),
  neverForgotten: toCodePattern(".size>1&&!@table[@pokemon.id]?.includes(@move[1]))@forgotten.add(@move);"),
  learningFromStageBefore: toCodePattern(
    "=@table.has(@pokemon.id)&&@evolutions[@pokemon.id]&&@byId[@evolutions[@pokemon.id].from]?.learnAll;",
  ),
  finalLevels: toCodePattern(
    "[@name,@level]of Object.entries(@table[@pokemon.id]||@table[@pokemon.mega?@game.FORMS?.baseOf?.(@pokemon.id):0]||{})){" +
      "const @known=@list.find(@entry=>@entry[1]===@name);" +
      "@known?(!@pokemon.mega||@table[@pokemon.id])&&(@known[0]=@level):(!@pokemon.mega||@table[@pokemon.id]||" +
      "!@list.some(@other=>@other[0]<=@level&&@counts(@other[1])&&@game.MOVES[@other[1]].type===@game.MOVES[@name].type&&" +
      "@getHit(@other[1])>=@getHit(@name)))&&@list.push([@level,@name,@pokemon.id])}",
  ),
};

/** Such as `,d.id===1&&f.push([101,"tackle",101])`. Nobody can learn a move beyond the highest level. */
const UNREACHABLE_MOVE: RegExp = toCodePattern(",@pokemon.id===@id&&@reached.push([101,@move,@level])", {
  id: /\d+/,
  move: /"[^"]+"/,
  level: /\d+/,
});
/** The end of the work on a list. */
const LAST_STEP: RegExp = toCodePattern(
  ".sort((@one,@other)=>@one[0]-@other[0])@unreachableMoves;for(const @entry of @list)Object.freeze(",
  { unreachableMoves: new RegExp(`(?:${UNREACHABLE_MOVE.source})*`) },
);

export function readMoveExceptions(code: string, game: AnyNode): MoveExceptions {
  const position: number = code.search(PLACE_OF_LISTS);

  if (position < 0) {
    throw createChangeError("the place where they are put together");
  }

  const work: AnyNode = findFunctionAround(game, position);
  const text: string = code.slice(work.start, position);
  const readTable: (use: TableUse) => GameValue = (use: TableUse) =>
    readValue(findDeclaredValue(work, findTableName(text, use)));

  if (!LAST_STEP.test(text)) {
    throw createChangeError("the last step");
  }

  return {
    endedEvolutions: toMapById(readTable("endedEvolutions"), toIds),
    changedLists: findChangedLists(text, toMapById(readTable("addedMoves"), getLearnedMoves)),
    neverForgotten: toMapById(readTable("neverForgotten"), toMoveNames),
    leftOut: toMapById(readTable("leftOut"), toMoveNames),
    learningFromStageBefore: new Set(toIds(readTable("learningFromStageBefore"))),
    finalLevels: toMapById(readTable("finalLevels"), toMovesWithLevels),
  };
}

function findTableName(text: string, use: TableUse): string {
  const name: string | undefined = USES[use].exec(text)?.groups?.["table"];

  if (name === undefined) {
    throw createChangeError(`the use of "${use}"`);
  }

  return name;
}

function toMapById<Value>(table: GameValue, convert: (value: GameValue) => Value): Map<number, Value> {
  const entries: [string, GameValue][] = Object.entries(toFields(table, "the exceptions of single Pokémon"));

  return new Map(entries.map(([id, value]: [string, GameValue]) => [Number(id), convert(value)]));
}

function toIds(value: GameValue): number[] {
  return toNumbers(value, "the ids of an exception");
}

function toMoveNames(value: GameValue): string[] {
  return toTexts(value, "the moves of an exception");
}

function toMovesWithLevels(value: GameValue): LearnedMove[] {
  const levels: Fields = toFields(value, "the levels of an exception");

  return Object.entries(levels).map(([move, level]: [string, GameValue]): LearnedMove => [
    toNumber(level, `the level of ${move}`),
    move,
  ]);
}
