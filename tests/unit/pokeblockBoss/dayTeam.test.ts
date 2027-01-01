import { describe, expect, it, vi } from "vitest";
import type { Mock, MockInstance } from "vitest";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { createAttacker } from "../../../src/pokeblockBoss/logic/attackers/attacker";
import type { Attacker } from "../../../src/pokeblockBoss/logic/attackers/model/interfaces/attacker";
import { createDayBoss } from "../../../src/pokeblockBoss/logic/boss/dayBoss";
import type { DayBoss } from "../../../src/pokeblockBoss/logic/boss/model/interfaces/dayBoss";
import { findDayTeam } from "../../../src/pokeblockBoss/logic/dayTeam";
import { calculateProgress } from "../../../src/pokeblockBoss/logic/fight/expectedFight";
import type { DayChoice } from "../../../src/pokeblockBoss/model/interfaces/dayChoice";
import { canBeTogether } from "../../../src/teams/teamRules";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PATIENT } from "../madeUp/patientPortions";
import { BLACK_KYUREM, GARCHOMP, KYUREM, MAGIKARP, METAGROSS, SNORLAX, WHITE_KYUREM } from "../madeUp/pokemonIds";
import { createVariedPokemon } from "../madeUp/manyPokemon";
import { ALL_TASTES, ATTACK_TASTE } from "./items";
import { createSave } from "../madeUp/createSave";

const TEAM_SIZE: number = 10;
const CHOICE: DayChoice = { bossId: SNORLAX, item: ATTACK_TASTE };

function toAttackers(pokemon: readonly OwnedPokemon[], choice: DayChoice): [Attacker[], DayBoss] {
  const boss: DayBoss | undefined = createDayBoss(choice);

  if (boss === undefined) {
    throw new Error("The game's data doesn't know the boss.");
  }

  return [pokemon.map((one: OwnedPokemon) => createAttacker(one, boss)), boss];
}

describe("findDayTeam", () => {
  it.each([ATTACK_TASTE, ALL_TASTES])(
    "finds ten who may stand together, and no exchange is better: %s",
    async (item: string) => {
      const pokemon: OwnedPokemon[] = createVariedPokemon();
      const choice: DayChoice = { bossId: SNORLAX, item };
      const team: OwnedPokemon[] = await findDayTeam(choice, await createSave(pokemon), PATIENT);
      const [members, boss]: [Attacker[], DayBoss] = toAttackers(team, choice);
      const [others]: [Attacker[], DayBoss] = toAttackers(
        pokemon.filter((one: OwnedPokemon) => !team.includes(one)),
        choice,
      );
      const progress: number = calculateProgress(members, boss);

      expect(team).toHaveLength(TEAM_SIZE);
      expect(new Set(members.map(({ group }: Attacker) => group)).size).toBe(TEAM_SIZE);

      for (const other of others) {
        for (const place of members.keys()) {
          const changed: Attacker[] = members.with(place, other);
          const allowed: boolean = changed.every(
            (member: Attacker) => member === other || canBeTogether(member, other),
          );
          expect(allowed && calculateProgress(changed, boss) > progress + 1e-9).toBe(false);
        }
      }
    },
  );

  it("never sends one who is on an expedition, until it has been collected", async () => {
    const pokemon: OwnedPokemon[] = createVariedPokemon();
    const best: OwnedPokemon[] = await findDayTeam(CHOICE, await createSave(pokemon), PATIENT);
    const away: OwnedPokemon[] = best.slice(0, 3);
    const slots: object[] = [{ bay: 0, team: away.map(({ uid }: OwnedPokemon) => uid) }];
    const team: OwnedPokemon[] = await findDayTeam(CHOICE, await createSave(pokemon, { under: { slots } }), PATIENT);

    expect(team).toHaveLength(TEAM_SIZE);
    expect(team.filter((one: OwnedPokemon) => away.includes(one))).toEqual([]);
  });

  it("leaves out those from the new one of two linked regions, as the game does for this boss", async () => {
    const fromKalos: OwnedPokemon = createOwnedPokemon(GARCHOMP, { homeRegion: "kalos" });
    const fromUnova: OwnedPokemon = createOwnedPokemon(METAGROSS, { homeRegion: "unova" });
    const pokemon: OwnedPokemon[] = [fromKalos, fromUnova];
    const linked: Save = await createSave(pokemon, { link: { from: "unova", to: "kalos" } });

    expect(await findDayTeam(CHOICE, linked, PATIENT)).toEqual([fromUnova]);
    expect(await findDayTeam(CHOICE, await createSave(pokemon), PATIENT)).toHaveLength(2);
  });

  it("shows whom there is when that is fewer than ten, and only one of each group", async () => {
    const pokemon: OwnedPokemon[] = [
      createOwnedPokemon(MAGIKARP),
      createOwnedPokemon(GARCHOMP, { level: 50 }),
      createOwnedPokemon(GARCHOMP),
      ...[KYUREM, BLACK_KYUREM, WHITE_KYUREM].map((id: number) => createOwnedPokemon(id)),
    ];
    const team: OwnedPokemon[] = await findDayTeam(CHOICE, await createSave(pokemon), PATIENT);
    const [members]: [Attacker[], DayBoss] = toAttackers(team, CHOICE);

    expect(team).toContain(pokemon[0]);
    expect(team).toContain(pokemon[2]);
    expect(team).not.toContain(pokemon[1]);
    expect(new Set(members.map(({ group }: Attacker) => group)).size).toBe(team.length);
    // The weakest one stands last.
    expect(team.at(-1)).toBe(pokemon[0]);
    expect(await findDayTeam(CHOICE, await createSave([]), PATIENT)).toEqual([]);
  });

  it("tells that it searches only when there is somebody to send", async () => {
    const onSearch: Mock = vi.fn();
    await findDayTeam(CHOICE, await createSave([]), PATIENT, onSearch);
    expect(onSearch).not.toHaveBeenCalled();

    await findDayTeam(CHOICE, await createSave([createOwnedPokemon(GARCHOMP)]), PATIENT, onSearch);
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it("gives the same team whatever the order in the save", async () => {
    const pokemon: OwnedPokemon[] = createVariedPokemon();

    expect(await findDayTeam(CHOICE, await createSave(pokemon.toReversed()), PATIENT)).toEqual(
      await findDayTeam(CHOICE, await createSave(pokemon), PATIENT),
    );
  });

  it("has no team for a boss that isn't in the data, and says so once", async () => {
    const warn: MockInstance = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const save: Save = await createSave([createOwnedPokemon(GARCHOMP)]);

    expect(await findDayTeam({ bossId: MAGIKARP, item: ATTACK_TASTE }, save, PATIENT)).toEqual([]);
    expect(await findDayTeam({ bossId: MAGIKARP, item: ATTACK_TASTE }, save, PATIENT)).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
