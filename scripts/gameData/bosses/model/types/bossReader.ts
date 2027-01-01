import type { AnyNode } from "acorn";
import type { PokedexEntry } from "../../../pokedex/model/interfaces/pokedexEntry.ts";

/**
 * Reads all bosses of one kind of fight from the game's code. `types` is the game's list of types, whose positions the data uses, and
 * `ordinary` everyone whom the game sends as an opponent that is nothing special: fully evolved and not legendary.
 */
export type BossReader = (game: AnyNode, types: readonly string[], ordinary: readonly PokedexEntry[]) => object;
