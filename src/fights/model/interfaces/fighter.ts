import type { Move } from "../../../game/data/model/interfaces/move";
import type { StatusMove } from "../../../game/data/model/interfaces/statusMove";
import type { BattleStats } from "../../../game/stats/model/interfaces/battleStats";
import type { StatSources } from "../../../game/stats/model/interfaces/statSources";

/** A Pokémon with everything it brings into one kind of fight, whether the player owns it or meets it. It never changes. */
export interface Fighter {
  /** Level and rank in it are those that count in the fight. */
  sources: StatSources;
  /** Its own level, which decides about its moves also where it fights at a lower one. */
  ownLevel: number;
  switchedOffMoves: ReadonlySet<string>;
  stats: BattleStats;
  /** From the lowest level up, without those that the game never lets a Pokémon use. */
  attacks: readonly Move[];
  /** The last one learned comes first, because the game takes the last one that would work. */
  statusMoves: readonly StatusMove[];
  /** What it adds to the strength of its team, from 1 on (`TeamStrengthEffect`). */
  teamStrength: number;
}
