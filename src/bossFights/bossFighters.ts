import { createOpponent } from "../fights/fighters";
import type { Fighter } from "../fights/model/interfaces/fighter";
import type { Opponent } from "../fights/model/interfaces/opponent";
import type { BossSetup } from "./model/interfaces/bossSetup";

/** The boss in every form that it takes during the fight, which is only one for nearly all of them. */
export function createBossFighters({ boss, otherForms = [], kind }: BossSetup): [Fighter, ...Fighter[]] {
  return [createOpponent(boss, kind), ...otherForms.map((form: Opponent) => createOpponent(form, kind))];
}
