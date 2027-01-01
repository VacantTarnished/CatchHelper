import data from "../../generated/gameData.json";
import type { EliteLeague } from "./model/interfaces/eliteLeague";

const LEAGUES: ReadonlyMap<string, EliteLeague> = new Map(
  data.bosses.eliteLeagues.map((league: EliteLeague) => [league.region, league]),
);

/** Nothing for a league that the game has added since the data was made. */
export function findEliteLeague(region: string): EliteLeague | undefined {
  return LEAGUES.get(region);
}
