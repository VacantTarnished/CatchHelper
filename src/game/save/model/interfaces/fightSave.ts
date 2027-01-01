import type { Expedition } from "./expedition";
import type { Save } from "./save";

/**
 * The part of the save that a team for a fight may be worked out from, in every fight but the Underground. A team is remembered as long as
 * nothing in here changes (`describeFightSave`). So a fight that needs more gets it from here, and whoever adds it has to compare it too.
 */
export interface FightSave extends Pick<
  Save,
  "pokemon" | "uidsRestingFromFirstShield" | "uidsRestingFromSecondShield" | "worldBossWeek" | "speed" | "linkedRegion"
> {
  underground: {
    /** Of the Underground only who is away counts. */
    expeditions: readonly Pick<Expedition, "uids" | "members">[];
  };
}
