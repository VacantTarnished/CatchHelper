import { toTexts } from "../gameCode/checkedConversions.ts";
import { toCodePattern } from "../gameCode/codePattern.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import type { PokedexEntry } from "../pokedex/model/interfaces/pokedexEntry.ts";
import type { LearnedMove } from "../pokedex/model/types/learnedMove.ts";
import { getLearnedMoves } from "../pokedex/pokedexValues.ts";
import { createChangeError } from "./changeError.ts";
import type { ChangedList } from "./model/interfaces/changedList.ts";
import type { FoundChange } from "./model/interfaces/foundChange.ts";

/** Such as `for(const d of forms(1))d.learn=d.learn.filter(([,m])=>m!=="tackle");` */
const REMOVED_MOVE: RegExp = toCodePattern(
  "for(const @form of @getForms(@id))@form.learn=@form.learn.filter(([,@move])=>@move!==@moves);",
  { id: /\d+/, moves: /"[^"]+"/ },
);
/** Such as `for(const d of forms(1))d.learn=[...d.learn,[5,"tackle"]].filter(…);` */
const ADDED_MOVES: RegExp = toCodePattern(
  "for(const @form of @getForms(@id))@form.learn=[...@form.learn,@moves].filter(",
  { id: /\d+/, moves: /(?:\[\d+,"[^"]+"\],?)+/ },
);
/** Everything that changes a list has to be one of the known changes, or a new one would go unnoticed. */
const CHANGE_OF_LIST: RegExp = /\.learn=/g;
/** The table of added moves has a single place that uses it, for all its Pokémon. */
const CHANGES_BY_THE_TABLE: number = 1;

/** `addedAlone` are the moves of the game's table, which the forms of a Pokémon don't get. */
export function findChangedLists(text: string, addedAlone: ReadonlyMap<number, readonly LearnedMove[]>): ChangedList[] {
  const removed: ChangedList[] = findChanges(text, REMOVED_MOVE).map(({ id, moves }: FoundChange) => ({
    id,
    withForms: true,
    added: [],
    removed: toTexts(moves, "the moves that are taken from a Pokémon"),
  }));
  const added: ChangedList[] = findChanges(text, ADDED_MOVES).map(({ id, moves }: FoundChange) => ({
    id,
    withForms: true,
    added: getLearnedMoves(moves),
    removed: [],
  }));
  const understood: number = CHANGES_BY_THE_TABLE + removed.length + added.length;

  if ([...text.matchAll(CHANGE_OF_LIST)].length !== understood) {
    throw createChangeError("a change for a single Pokémon");
  }

  return [
    ...[...addedAlone].map(([id, moves]: [number, readonly LearnedMove[]]) => ({
      id,
      withForms: false,
      added: moves,
      removed: [],
    })),
    ...removed,
    ...added,
  ];
}

function findChanges(text: string, pattern: RegExp): FoundChange[] {
  return [...text.matchAll(new RegExp(pattern, "g"))].map(({ groups }: RegExpMatchArray) => ({
    id: Number(groups?.["id"]),
    moves: JSON.parse(`[${groups?.["moves"] ?? ""}]`) as GameValue,
  }));
}

/** The Pokédex with the lists that the game itself goes on with. */
export function applyChangedLists(pokedex: readonly PokedexEntry[], changes: readonly ChangedList[]): PokedexEntry[] {
  return pokedex.map((entry: PokedexEntry) => {
    const changesOfEntry: ChangedList[] = changes.filter(
      ({ id, withForms }: ChangedList) => entry.id === id || (withForms && entry.baseId === id && !entry.mega),
    );
    const added: LearnedMove[] = changesOfEntry.flatMap((change: ChangedList) => change.added);
    const removed: Set<string> = new Set(changesOfEntry.flatMap((change: ChangedList) => change.removed));
    const kept: LearnedMove[] = entry.learned.filter(([, move]: LearnedMove) => !removed.has(move));

    return { ...entry, learned: [...kept, ...added] };
  });
}
