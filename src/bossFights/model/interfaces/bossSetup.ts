import type { Fighter } from "../../../fights/model/interfaces/fighter";
import type { FightKind } from "../../../fights/model/interfaces/fightKind";
import type { Opponent } from "../../../fights/model/interfaces/opponent";

/** A boss with all that decides about a fight against it, but the team. */
export interface BossSetup {
  kind: FightKind;
  boss: Opponent;
  /** The forms that it takes besides, for a boss that changes during the fight (`BossRules.burstMovesOfForms`, with `boss` as the first). */
  otherForms?: readonly Opponent[];
  /** Who fights on the player's side without being one of theirs, as in a shiny raid. */
  companions?: readonly Fighter[];
}
