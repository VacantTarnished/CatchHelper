import type { FightSave } from "../../../game/save/model/interfaces/fightSave";
import type { BossTask } from "../../../teams/model/interfaces/bossTask";
import type { HighestTier } from "./highestTier";

/** A fight of the player's own team against one boss, as far as it has to be known to recommend a team for it. */
export interface BossFight {
  /** As in `OpenFight`. */
  id: string;
  /** Has nothing for a fight that the game's data doesn't know. */
  loadTask: (save: FightSave) => Promise<BossTask | undefined>;
  /**
   * The same boss in its highest tier, for a fight in one of the lower ones. The player gets one team for all of them when it is good enough
   * there. Missing for a fight that stands alone.
   */
  highestTier?: HighestTier;
  /** Whether the time counts too for a player who wants the fastest team. Otherwise only how often a team wins does. */
  speedCounts?: boolean;
  /**
   * For a boss whose strength of the week the save doesn't always have. As long as it is missing, the team is found with the usual one, and
   * nothing is said about how well it does. Missing for a boss that is always known.
   */
  isStrengthKnown?: (save: FightSave) => boolean;
  /** Tells in the console why there is no team for a fight that isn't known. */
  unknownFight: string;
}
