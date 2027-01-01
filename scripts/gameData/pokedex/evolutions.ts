import type { AnyNode } from "acorn";
import { toFields, toListOfFields, toNumber } from "../gameCode/checkedConversions.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import { readAssignedValue } from "../gameCode/valueReader.ts";
import type { Evolution } from "./model/interfaces/evolution.ts";

/**
 * Which Pokémon each one evolves from. A form that evolves has its own entry; the first way that is named counts. `ended` names
 * by the earlier stage those that don't exist in the game anymore.
 *
 * The game adds a few more when it starts: those that single forms name in `evo`, and two forms of Kalos. They are not read, because
 * a form without an entry counts as evolving like the Pokémon that it is a form of (`attackLists.ts`), and each of these does.
 */
export function readEvolutions(game: AnyNode, ended: ReadonlyMap<number, readonly number[]>): Map<number, Evolution> {
  const evolutions: Map<number, Evolution> = new Map();
  const waysById: Fields = toFields(readAssignedValue(game, "EVOLUTIONS"), "the evolutions");

  for (const [id, ways] of Object.entries(waysById)) {
    const fromPokemonId: number = Number(id);

    for (const { to, level } of toListOfFields(ways, `the evolutions of ${id}`, "an evolution")) {
      const target: number = toNumber(to, "the target of an evolution");

      if (!evolutions.has(target) && ended.get(fromPokemonId)?.includes(target) !== true) {
        evolutions.set(target, { fromPokemonId, level: getLevel(level), ended: false });
      }
    }
  }

  for (const [fromPokemonId, targets] of ended) {
    for (const target of targets) {
      if (!evolutions.has(target)) {
        evolutions.set(target, { fromPokemonId, level: 0, ended: true });
      }
    }
  }

  return evolutions;
}

/** An evolution that needs an item or something else has no level. */
function getLevel(level: GameValue): number {
  return typeof level === "number" ? level : 0;
}
