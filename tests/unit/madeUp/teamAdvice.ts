import type { TeamAdvice } from "../../../src/underground/logic/recommendation/model/interfaces/teamAdvice";

/** What could be recommended for a slot, for tests that don't care how it was worked out. */
export function createTeamAdvice(changes: Partial<TeamAdvice> = {}): TeamAdvice {
  return {
    slot: 0,
    theme: { key: "crystal", opponents: [], guards: [] },
    team: [],
    floors: { start: 1, lowestFall: 10, highestFall: 20 },
    ...changes,
  };
}
