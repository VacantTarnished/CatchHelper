import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import type { Portions } from "../../../pacing/portions";
import { describeTraits } from "../../../picks/traits";
import { estimateFloorsOfSentTeam } from "../floors/floorEstimate";
import type { FloorEstimate } from "../floors/model/interfaces/floorEstimate";
import { sortSentTeam } from "../teams/teams";
import { getStartFloors } from "./availability";
import type { TeamAdvice } from "./model/interfaces/teamAdvice";
import type { TeamAway } from "./model/interfaces/teamAway";
import { describeTeamAway } from "./situation";

/**
 * What is shown for the teams that are away. It is worked out once for each expedition and kept until that is
 * collected, so it stays the same all the while. It is our own estimate from who was sent, and knows nothing of how the expedition goes.
 */
export class TeamsAway {
  private knownAdvice: Map<string, TeamAdvice> = new Map();

  /**
   * Forgets who is back.
   * A team that has left just as it was recommended keeps what was shown for it, also when an equal copy went instead of a recommended one.
   */
  update(teams: readonly TeamAway[], recommended: readonly TeamAdvice[]): void {
    const stillKnown: Map<string, TeamAdvice> = new Map();

    for (const team of teams) {
      const key: string = describeTeamAway(team);
      const known: TeamAdvice | undefined =
        this.knownAdvice.get(key) ?? recommended.find((advice: TeamAdvice) => isFollowedBy(advice, team));

      if (known !== undefined) {
        stillKnown.set(key, known);
      }
    }

    this.knownAdvice = stillKnown;
  }

  /** Those for which nothing has to be worked out any more. */
  getKnown(teams: readonly TeamAway[]): TeamAdvice[] {
    return teams
      .map((team: TeamAway) => this.knownAdvice.get(describeTeamAway(team)))
      .filter((advice: TeamAdvice | undefined) => advice !== undefined);
  }

  async getAll(teams: readonly TeamAway[], portions: Portions): Promise<TeamAdvice[]> {
    const all: TeamAdvice[] = [];

    for (const team of teams) {
      const key: string = describeTeamAway(team);
      const advice: TeamAdvice = this.knownAdvice.get(key) ?? (await estimateTeam(team, portions));
      this.knownAdvice.set(key, advice);
      all.push(advice);
    }

    return all;
  }
}

/** The numbers of a recommendation hold only for the floor that it names. */
function isFollowedBy(advice: TeamAdvice, team: TeamAway): boolean {
  return isRecommendedTeam(team, advice) && advice.floors.start === team.startFloor;
}

/** Whether the player has sent this team into this slot, or copies that are equal to it, from whatever floor. */
export function isRecommendedTeam({ slot, theme, team }: TeamAway, advice: TeamAdvice): boolean {
  return advice.slot === slot && advice.theme === theme && describeMembers(advice.team) === describeMembers(team);
}

/** In whatever order they were picked. */
function describeMembers(team: readonly OwnedPokemon[]): string {
  return team.map(describeTraits).sort().join();
}

async function estimateTeam({ slot, theme, team, startFloor }: TeamAway, portions: Portions): Promise<TeamAdvice> {
  const sorted: OwnedPokemon[] = await sortSentTeam(team, theme, portions);
  // The game could stop offering a floor while a team that started there is still away.
  const startFloors: Set<number> = new Set([...getStartFloors({ record: startFloor }), startFloor]);
  const floors: FloorEstimate = await estimateFloorsOfSentTeam(theme, sorted, [...startFloors], portions);

  return { slot, theme, team: sorted, floors };
}
