import type { OpenFight } from "./model/interfaces/openFight";

/** The same fight with nothing but the team in its row, as in a fight that has no more from the start. */
export function showTeamOnly(fight: OpenFight): OpenFight {
  const { id, places, lentHavePlaces }: OpenFight = fight;

  return {
    id,
    places,
    lentHavePlaces,
    findTeam: (...given: Parameters<OpenFight["findTeam"]>) => fight.findTeam(...given),
  };
}
