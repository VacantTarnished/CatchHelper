import type { TriedTeam } from "./triedTeam";
import type { Raider } from "./raider";

/** A team that differs from another one in one member: another one, one less or one more. */
export interface TeamChange {
  /** Nothing when somebody only joins. */
  leaving?: Raider;
  /** Nothing when somebody only leaves. */
  joining?: Raider;
  triedTeam: TriedTeam;
}
