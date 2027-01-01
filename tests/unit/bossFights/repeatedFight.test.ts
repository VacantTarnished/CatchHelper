import { describe, expect, it } from "vitest";
import type { BossSetup } from "../../../src/bossFights/model/interfaces/bossSetup";
import type { FightOutcome } from "../../../src/bossFights/model/interfaces/fightOutcome";
import { RepeatedFight } from "../../../src/bossFights/repeatedFight";
import { createTeamMember } from "../../../src/fights/fighters";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { createBossTask } from "../madeUp/bossTask";
import { createChangingBossTask } from "../madeUp/changingBoss";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { SNORLAX } from "../madeUp/pokemonIds";
import { createStrongTeam } from "../madeUp/strongPokemon";

const TEAM: readonly OwnedPokemon[] = createStrongTeam();
const SEED: number = 7;
const PLACES: readonly number[] = Array.from({ length: 40 }, (_: unknown, place: number) => place);
const USUAL: BossSetup = createBossTask();
const WITH_COMPANION: BossSetup = {
  ...USUAL,
  companions: [createTeamMember(createOwnedPokemon(SNORLAX), USUAL.kind)],
};

function fightAt(setup: BossSetup, place: number, seed: number = SEED): FightOutcome {
  const fight: RepeatedFight = new RepeatedFight(setup);
  fight.bringTeam(TEAM);

  return fight.fightOnce(seed, place);
}

describe("RepeatedFight", () => {
  it.each([
    ["a usual boss", USUAL],
    ["a boss that changes its form", createChangingBossTask([])],
    ["a boss against which others help", WITH_COMPANION],
  ])("ends the same against %s, whatever was fought before", (_: string, setup: BossSetup) => {
    const alone: FightOutcome[] = PLACES.map((place: number) => fightAt(setup, place));
    const used: RepeatedFight = new RepeatedFight(setup);
    used.bringTeam(TEAM.toReversed());
    used.fightOnce(SEED, 0);
    used.bringTeam(TEAM);

    expect(PLACES.map((place: number) => used.fightOnce(SEED, place))).toEqual(alone);
    expect(PLACES.toReversed().map((place: number) => used.fightOnce(SEED, place))).toEqual(alone.toReversed());
  });

  it("has other luck at every place and with every seed", () => {
    const outcomes: FightOutcome[] = PLACES.map((place: number) => fightAt(USUAL, place));

    expect(new Set(outcomes.map(({ teamHealth }: FightOutcome) => teamHealth)).size).toBeGreaterThan(PLACES.length / 2);
    expect(PLACES.map((place: number) => fightAt(USUAL, place, SEED + 1))).not.toEqual(outcomes);
  });
});
