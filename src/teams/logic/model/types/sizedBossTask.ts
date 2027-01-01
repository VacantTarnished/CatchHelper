import type { BossTask } from "../../../model/interfaces/bossTask";

/** A task that says how many Pokémon the team has at least and at most. */
export type SizedBossTask = BossTask & Required<Pick<BossTask, "fewest" | "most">>;
