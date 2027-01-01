import { describe, expect, it } from "vitest";
import { estimateBossFight } from "../../../src/estimates/bossEstimate";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { SwitchKind } from "../../../src/switches/model/enums/switchKind";
import type { SwitchAdvice } from "../../../src/switches/model/interfaces/switchAdvice";
import { listSwitchAdvice } from "../../../src/switches/switchAdvice";
import { describeSwitches } from "../../../src/switches/switchedMoves";
import { takeVersionsFrom } from "../../../src/switches/versions";
import { findBossTeam, findFastBossTeam } from "../../../src/teams/bossTeam";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { findSwitchedTeam } from "../../../src/teams/switchedTeam";
import { SWITCHED_IDS } from "../../testPage/saves/switchedIds";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { FLORGES, GARCHOMP, KYUREM, TYRANITAR, VIVILLON } from "../madeUp/pokemonIds";
import { createBossTask } from "../madeUp/bossTask";
import { createZoneFight } from "../../../src/fights/fightKinds";
import { createSwitchedPokemon, createSwitchedTask, FOUL_PLAY } from "../madeUp/switchedFight";

const SPEED: number = 4;
const SURE_POWER: number = 2;
/** In fights that neither the search nor its comparison has seen, the gain can be a little less than the 3 points that they ask for. */
const LOWEST_GAIN: number = 0.02;
const DEOXYS_ATTACK: number = 38601;
const HARD_POWER: number = 3.2;
/** So many that there is another team for every choice of switches. */
const MANY_IDS: readonly number[] = [...SWITCHED_IDS, ...[625, 302, 461, 491, 430, 359, 94, 609]];
/** The best attack against Hoopa is missing everywhere, and not each of them is worth switching it on again. */
const OFF_IN_MANY: Readonly<Record<number, readonly string[]>> = {
  [TYRANITAR]: [FOUL_PLAY],
  430: [FOUL_PLAY],
  461: [FOUL_PLAY],
  491: [FOUL_PLAY],
  560: [FOUL_PLAY, "throat-chop"],
  625: [FOUL_PLAY],
};
/** Against Deoxys in its Attack Forme each attack brings a little, and no change alone is worth it: the id and the rank of each, and what is off. */
const MANY_SMALL: readonly (readonly [number, number, readonly string[]])[] = [
  [72821, 0, ["future-sight", "moonblast"]],
  [47905, 0, ["leaf-storm"]],
  [GARCHOMP, 2, []],
  [KYUREM, 1, ["draco-meteor"]],
  [244, 2, []],
  [64201, 4, []],
  [466, 3, ["supercell-slam"]],
  [49308, 2, ["future-sight"]],
  [251, 2, ["leaf-storm", "solar-blade"]],
  [47902, 2, ["thunder"]],
  [49311, 2, ["future-sight"]],
  [497, 2, ["leaf-storm"]],
  [196, 0, ["skull-bash"]],
];
const LEFT_OVER: Readonly<Record<number, readonly string[]>> = {
  // It hardly uses that one.
  [FLORGES]: ["petal-dance"],
  [TYRANITAR]: [FOUL_PLAY],
};

function find(task: BossTask, speed?: number): Promise<readonly OwnedPokemon[]> {
  return findSwitchedTeam(task, speed, PATIENT, PAGE_FIGHTS);
}

/** What the advice says, by the id of the Pokémon. */
function readAdvice(team: readonly OwnedPokemon[], owned: readonly OwnedPokemon[]): Record<number, SwitchKind> {
  return Object.fromEntries(
    listSwitchAdvice(team, owned).map(({ pokemon, kind }: SwitchAdvice) => [pokemon.species.id, kind]),
  );
}

async function estimateChance(task: BossTask, team: readonly OwnedPokemon[]): Promise<number> {
  return (await estimateBossFight(task, team, SPEED, PAGE_FIGHTS)).chance;
}

describe("findSwitchedTeam", () => {
  it("asks one to only give conditions when the team wins clearly more often with that", async () => {
    const owned: OwnedPokemon[] = createSwitchedPokemon();
    const task: BossTask = createSwitchedTask(owned);
    const team: readonly OwnedPokemon[] = await find(task);
    const usual: OwnedPokemon[] = await findBossTeam(task, PATIENT, PAGE_FIGHTS);

    expect(readAdvice(team, owned)).toEqual({ [VIVILLON]: SwitchKind.LeaveOn });
    expect((await estimateChance(task, team)) - (await estimateChance(task, usual))).toBeGreaterThan(LOWEST_GAIN);
  });

  it("asks for nothing that another fight has left switched off when the team wins without it", async () => {
    const owned: OwnedPokemon[] = createSwitchedPokemon(LEFT_OVER);

    expect(readAdvice(await find(createSwitchedTask(owned, SURE_POWER)), owned)).toEqual({});
  });

  it("undoes the switches of another fight, but not those that make hardly a difference", async () => {
    const owned: OwnedPokemon[] = createSwitchedPokemon(LEFT_OVER);
    const team: readonly OwnedPokemon[] = await find(createSwitchedTask(owned));

    expect(team.map(({ species }: OwnedPokemon) => species.id)).toContain(FLORGES);
    expect(readAdvice(team, owned)).toEqual({
      [VIVILLON]: SwitchKind.LeaveOn,
      [TYRANITAR]: SwitchKind.SwitchOn,
    });
  });

  it.each([undefined, SPEED])(
    "finds the same team again once the player has switched what it says, and then nothing to switch (speed %s)",
    async (speed: number | undefined) => {
      const owned: OwnedPokemon[] = createSwitchedPokemon(LEFT_OVER);
      const team: readonly OwnedPokemon[] = await find(createSwitchedTask(owned), speed);
      const followed: OwnedPokemon[] = takeVersionsFrom(team, owned);
      const nextTeam: readonly OwnedPokemon[] = await find(createSwitchedTask(followed), speed);

      expect(readAdvice(team, owned)).not.toEqual({});
      expect(nextTeam.map(describeSwitches).sort()).toEqual(team.map(describeSwitches).sort());
      expect(readAdvice(nextTeam, followed)).toEqual({});
    },
  );

  it("finds the same team again also where some of the switches are left as they are", async () => {
    const owned: OwnedPokemon[] = MANY_IDS.map((id: number) =>
      createOwnedPokemon(id, { rank: 2, switchedOffMoves: new Set(OFF_IN_MANY[id]) }),
    );
    const team: readonly OwnedPokemon[] = await find(createSwitchedTask(owned, HARD_POWER));
    const followed: OwnedPokemon[] = takeVersionsFrom(team, owned);

    expect(listSwitchAdvice(team, owned)).not.toEqual([]);
    expect(team.some((member: OwnedPokemon) => member.switchedOffMoves.size > 0)).toBe(true);
    expect(await find(createSwitchedTask(followed, HARD_POWER))).toEqual(team);
  });

  it.each([undefined, SPEED])(
    "names the switches that bring a little each and a lot together (speed %s)",
    async (speed: number | undefined) => {
      const owned: OwnedPokemon[] = MANY_SMALL.map(([id, rank, off]: readonly [number, number, readonly string[]]) =>
        createOwnedPokemon(id, { rank, switchedOffMoves: new Set(off) }),
      );
      const task: BossTask = createBossTask({
        kind: createZoneFight({ hitPoints: 4, power: 2.6 }),
        boss: { id: DEOXYS_ATTACK, level: 100 },
        pokemon: owned,
      });
      const team: readonly OwnedPokemon[] = await find(task, speed);
      const usual: OwnedPokemon[] = await findBossTeam(task, PATIENT, PAGE_FIGHTS);

      expect(listSwitchAdvice(team, owned).length).toBeGreaterThan(1);
      expect((await estimateChance(task, team)) - (await estimateChance(task, usual))).toBeGreaterThan(0.06);
    },
  );

  it("gives the team of the usual search where nothing is worth switching", async () => {
    const task: BossTask = createSwitchedTask(createSwitchedPokemon(), SURE_POWER);

    expect(await find(task)).toEqual(await findBossTeam(task, PATIENT, PAGE_FIGHTS));
    expect(await find(task, SPEED)).toEqual(await findFastBossTeam(task, SPEED, PATIENT, PAGE_FIGHTS));
  });

  it("gives nobody when there is nobody to send", async () => {
    expect(await find(createSwitchedTask([]))).toEqual([]);
  });
});
