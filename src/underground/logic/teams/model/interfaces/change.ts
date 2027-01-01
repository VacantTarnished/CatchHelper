import type { Team } from "../../team";
import type { Finalist } from "./finalist";
import type { Joining } from "./joining";

/** A new member in the place of one that leaves. It is free, or comes from another team, which then gets someone else. */
export interface Change extends Joining {
  refill?: { team: Team; newcomer: Finalist };
}
