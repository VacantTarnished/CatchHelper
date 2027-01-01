import type { Finalist } from "./finalist";

/** Finalists of one kind (`getKindInTeams`), so that it doesn't matter which one is taken. */
export interface Kind {
  name: string;
  group: string;
  members: readonly Finalist[];
}
