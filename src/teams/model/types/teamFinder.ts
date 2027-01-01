import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import type { BossTask } from "../interfaces/bossTask";

/** One of the ways to look for a team against a boss. Calls `onSearch` as soon as it is sure that there will be one. */
export type TeamFinder = (task: BossTask, onSearch?: () => void) => Promise<readonly OwnedPokemon[]>;
