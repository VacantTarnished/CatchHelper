import data from "../../generated/gameData.json";
import type { LevelingRules } from "./model/interfaces/levelingRules";

export const LEVELING_RULES: LevelingRules = data.leveling;
/** Gives a Pokémon the XP that is missing for its next level. */
export const RARE_CANDY: string = "rare-candy";
