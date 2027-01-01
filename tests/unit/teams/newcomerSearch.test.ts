import { describe, expect, it } from "vitest";
import { createZoneFight } from "../../../src/fights/fightKinds";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import type { NewcomerTeam } from "../../../src/teams/model/interfaces/newcomerTeam";
import { createBossTask } from "../madeUp/bossTask";
import { findNewcomerTeams, NEWCOMER_EFFORT } from "../madeUp/newcomerTeams";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { GARCHOMP, MAGIKARP, METAGROSS, MEWTWO, SNORLAX, WHITE_KYUREM } from "../madeUp/pokemonIds";

const TEAM_IDS: readonly number[] = [GARCHOMP, METAGROSS, SNORLAX, MEWTWO];
const TEAM: readonly OwnedPokemon[] = TEAM_IDS.map((id: number) => createOwnedPokemon(id));
const TASK: BossTask = createBossTask({ kind: createZoneFight({ hitPoints: 1, power: 0.3 }), pokemon: TEAM });

function findTeams(newcomers: readonly OwnedPokemon[]): Promise<NewcomerTeam[]> {
  return findNewcomerTeams(TASK, newcomers, { team: TEAM, kept: [] });
}

/** Each one once, although there can be two teams with it. */
function listNewcomers(teams: readonly NewcomerTeam[]): OwnedPokemon[] {
  return [...new Set(teams.map(({ newcomer }: NewcomerTeam) => newcomer))];
}

describe("NewcomerSearch", () => {
  it("puts first who helps the team most, each with teams that they are in", async () => {
    const weak: OwnedPokemon = createOwnedPokemon(MAGIKARP, { level: 5 });
    const strong: OwnedPokemon = createOwnedPokemon(WHITE_KYUREM, { rank: 5 });
    const teams: NewcomerTeam[] = await findTeams([weak, strong]);

    expect(listNewcomers(teams)).toEqual([strong, weak]);

    for (const { newcomer, members } of teams) {
      expect(members).toContain(newcomer);
    }
  });

  it("goes on with as many as are wanted", async () => {
    const newcomers: OwnedPokemon[] = [WHITE_KYUREM, MAGIKARP, ...TEAM_IDS].map((id: number) =>
      createOwnedPokemon(id, { rank: 5 }),
    );

    expect(listNewcomers(await findTeams(newcomers))).toHaveLength(NEWCOMER_EFFORT.mostTeams);
  });

  it("puts a raised one in the place of itself, because the same Pokémon can't go twice", async () => {
    const raised: OwnedPokemon[] = TEAM.slice(0, 1).map((pokemon: OwnedPokemon) => ({ ...pokemon, rank: 5 }));
    const teams: NewcomerTeam[] = await findTeams(raised);

    expect(teams).not.toHaveLength(0);

    for (const { members } of teams) {
      expect(members.filter(({ species: { id } }: OwnedPokemon) => id === GARCHOMP)).toHaveLength(1);
    }
  });
});
