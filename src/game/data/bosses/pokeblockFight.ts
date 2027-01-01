import data from "../../generated/gameData.json";
import type { PokeblockFight } from "./model/interfaces/pokeblockFight";

// The script that makes the data file checks that the game's names of the stats are ours.
export const POKEBLOCK_FIGHT: PokeblockFight = data.bosses.pokeblockFight as PokeblockFight;
