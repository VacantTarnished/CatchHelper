import type { Fighter } from "../../../../model/interfaces/fighter";
import type { Matchup } from "../../../matchups/matchup";
import type { BossMoves } from "../../bossMoves";

/** A boss as it fights in one of its forms. Most have only one. */
export interface BossForm {
  fighter: Fighter;
  /** Its place among the forms, by which the matchups of the team go. */
  place: number;
  /** Against each of the team, by their places. */
  matchups: readonly Matchup[];
  moves: BossMoves;
}
