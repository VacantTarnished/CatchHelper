import { describe, expect, it } from "vitest";
import { FIRST_FLOOR } from "../../../../src/game/data/gameData";
import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import type { TeamAdvice } from "../../../../src/underground/logic/recommendation/model/interfaces/teamAdvice";
import { createPlainSave, getExpeditionsPerDay } from "../../../testPage/saves/madeUpSaves";
import { SaveKind } from "../../../testPage/saves/model/enums/saveKind";
import type { PlainSave } from "../../../testPage/saves/model/interfaces/plainSave";
import type { SavedExpedition } from "../../../testPage/saves/model/interfaces/savedExpedition";
import type { SavedPokemon } from "../../../testPage/saves/model/interfaces/savedPokemon";
import type { SavedUnderground } from "../../../testPage/saves/model/interfaces/savedUnderground";
import { NOW, TOMORROW } from "../../madeUp/days";
import { GARCHOMP, SNORLAX } from "../../madeUp/pokemonIds";
import { PatientReader } from "./patientReader";
import { getAdviceOf, getUids, sendTeam } from "./sending";

/** With these the other three teams would change when the first one is sent and all are chosen anew. */
const THEMES_THAT_COMPETE: Record<string, string> = { 0: "flooded", 1: "volcanic", 2: "frozen", 3: "ossuary" };

/** What can happen beside START in the first slot, while the second has an expedition and the third is free. */
const OTHER_CHANGES: Record<string, (save: PlainSave) => PlainSave> = {
  "a Pokémon got stronger": (save: PlainSave) => changeFirstPokemon(save, { rank: 5 }),
  "a Pokémon is gone": (save: PlainSave) => ({ ...save, mons: save.mons.slice(1) }),
  "another floor to start on is open": (save: PlainSave) => changeUnderground(save, { top: 150, best: 150 }),
  "a slot was bought": (save: PlainSave) =>
    changeUnderground(save, { extra: 3, next: { ...save.under.next, 3: "lush" } }),
  "another expedition was used up": (save: PlainSave) => changeUnderground(save, { sent: save.under.sent + 1 }),
  "a free slot offers another theme": (save: PlainSave) =>
    changeUnderground(save, { next: { ...save.under.next, 2: "lush" } }),
  "an expedition was collected": (save: PlainSave) =>
    changeUnderground(save, { slots: save.under.slots.filter(({ bay }: SavedExpedition) => bay !== 1) }),
};

function sendAll(save: PlainSave, teams: readonly TeamAdvice[]): PlainSave {
  return teams.reduce(sendTeam, save);
}

function createSaveWithCompetition(): PlainSave {
  const save: PlainSave = createPlainSave(SaveKind.Many, 4, NOW);

  return { ...save, under: { ...save.under, next: THEMES_THAT_COMPETE } };
}

function leaveExpeditions(save: PlainSave, left: number): PlainSave {
  return changeUnderground(save, { sent: getExpeditionsPerDay(4) - left });
}

function changeUnderground(save: PlainSave, changes: Partial<SavedUnderground>): PlainSave {
  return { ...save, under: { ...save.under, ...changes } };
}

function changeFirstPokemon(save: PlainSave, changes: Partial<SavedPokemon>): PlainSave {
  const mons: SavedPokemon[] = save.mons.map((pokemon: SavedPokemon, index: number) =>
    index === 0 ? { ...pokemon, ...changes } : pokemon,
  );

  return { ...save, mons };
}

function startLower(advice: TeamAdvice): TeamAdvice {
  return { ...advice, floors: { ...advice.floors, start: FIRST_FLOOR } };
}

function getUidOf({ team }: TeamAdvice, species: number): string {
  const found: OwnedPokemon | undefined = team.find((member: OwnedPokemon) => member.species.id === species);

  if (found === undefined) {
    throw new Error(`The team has no Pokémon ${species}.`);
  }

  return found.uid;
}

/** The team as the player sends it who picks another one instead of a recommended one. Only the uids of a team are sent. */
function exchange(advice: TeamAdvice, { mons }: PlainSave, uid: string, otherUid: string): TeamAdvice {
  expect(getUids(advice.team)).toContain(uid);
  expect(mons.map((pokemon: SavedPokemon) => pokemon.uid)).toContain(otherUid);
  const team: OwnedPokemon[] = advice.team.map((member: OwnedPokemon) =>
    member.uid === uid ? { ...member, uid: otherUid } : member,
  );

  return { ...advice, team };
}

/** A new choice makes new objects, also when the same teams come out. */
function countKept(before: readonly TeamAdvice[], after: readonly TeamAdvice[]): number {
  return after.filter((advice: TeamAdvice) => before.includes(advice)).length;
}

describe("the teams for the slots that are still free", () => {
  it("stay when the player sends the recommended ones, one after the other", async () => {
    const reader: PatientReader = new PatientReader();
    let save: PlainSave = createSaveWithCompetition();
    const teams: readonly TeamAdvice[] = await reader.read(save);
    expect(teams).toHaveLength(4);

    for (const team of teams) {
      save = sendTeam(save, team);

      expect(countKept(teams, await reader.ask(JSON.stringify(save)))).toBe(4);
    }
  });

  it("stay when the player sends several between two looks", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createSaveWithCompetition();
    const teams: readonly TeamAdvice[] = await reader.read(save);
    const several: PlainSave = sendAll(save, [getAdviceOf(teams, 3), getAdviceOf(teams, 0)]);

    expect(countKept(teams, await reader.read(several))).toBe(4);
  });

  it("stay wherever the save puts the new expedition among the others", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createPlainSave(SaveKind.Many, 4, NOW, [3]);
    const teams: readonly TeamAdvice[] = await reader.read(save);
    const sent: PlainSave = sendTeam(save, getAdviceOf(teams, 0));
    const shown: readonly TeamAdvice[] = await reader.read(
      changeUnderground(sent, { slots: sent.under.slots.toReversed() }),
    );

    expect(countKept(teams, shown)).toBe(4);
  });

  it("stay in the same slots when there are fewer expeditions left than slots", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = leaveExpeditions(createSaveWithCompetition(), 3);
    const teams: readonly TeamAdvice[] = await reader.read(save);
    expect(teams).toHaveLength(4);

    const shown: readonly TeamAdvice[] = await reader.read(sendTeam(save, getAdviceOf(teams, 0)));

    expect(shown).toHaveLength(4);
    expect(countKept(teams, shown)).toBe(4);
  });

  it("are each slot's own best when the player sends one and a single expedition is left", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = leaveExpeditions(createSaveWithCompetition(), 2);
    const teams: readonly TeamAdvice[] = await reader.read(save);
    const first: TeamAdvice = getAdviceOf(teams, 0);
    const sent: PlainSave = sendTeam(save, first);
    const shown: readonly TeamAdvice[] = await reader.read(sent);
    const others: string[] = shown.slice(1).flatMap(({ team }: TeamAdvice) => getUids(team));

    expect(shown.map(({ slot }: TeamAdvice) => slot)).toEqual([0, 1, 2, 3]);
    expect(getAdviceOf(shown, 0)).toBe(first);
    expect(countKept(teams, shown)).toBe(1);
    expect(others.some((uid: string) => getUids(first.team).includes(uid))).toBe(false);
    // Somebody is the best in several slots, and the page shows the same after it was loaded anew.
    expect(new Set(others).size).toBeLessThan(others.length);
    expect(shown.slice(1)).toEqual((await new PatientReader().read(sent)).slice(1));
  });

  it("are gone at once when the player sends the last expedition, from whatever floor", async () => {
    const save: PlainSave = leaveExpeditions(createSaveWithCompetition(), 1);
    const first: TeamAdvice = getAdviceOf(await new PatientReader().read(save), 0);

    for (const followed of [first, startLower(first)]) {
      const reader: PatientReader = new PatientReader();
      expect(await reader.read(save)).toHaveLength(4);
      const sent: string = JSON.stringify(sendTeam(save, followed));

      expect((await reader.ask(sent)).filter(({ slot }: TeamAdvice) => slot > 0)).toEqual([]);
      expect((await reader.readText(sent)).map(({ slot }: TeamAdvice) => slot)).toEqual([0]);
    }
  });

  it("stay when the player sends a recommended one from another floor, and only its own estimate changes", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createSaveWithCompetition();
    const teams: readonly TeamAdvice[] = await reader.read(save);
    const recommended: TeamAdvice = getAdviceOf(teams, 0);
    expect(recommended.floors.start).not.toBe(FIRST_FLOOR);

    const shown: readonly TeamAdvice[] = await reader.read(sendTeam(save, startLower(recommended)));

    expect(countKept(teams, shown)).toBe(3);
    expect(getUids(getAdviceOf(shown, 0).team).sort()).toEqual(getUids(recommended.team).sort());
    expect(getAdviceOf(shown, 0).floors.start).toBe(FIRST_FLOOR);
  });

  it("stay when an equal copy is sent, and those two change places when another slot was to get it", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createPlainSave(SaveKind.Copies, 2, NOW);
    const teams: readonly TeamAdvice[] = await reader.read(save);
    const [first, second]: [TeamAdvice, TeamAdvice] = [getAdviceOf(teams, 0), getAdviceOf(teams, 1)];
    const ownCopy: string = getUidOf(first, SNORLAX);
    const copyOfSecond: string = getUidOf(second, SNORLAX);

    const shown: readonly TeamAdvice[] = await reader.read(
      sendTeam(save, exchange(first, save, ownCopy, copyOfSecond)),
    );

    expect(getAdviceOf(shown, 0).floors).toBe(first.floors);
    expect(getAdviceOf(shown, 1).floors).toBe(second.floors);
    expect(getUids(getAdviceOf(shown, 1).team)).toEqual(
      getUids(second.team).map((uid: string) => (uid === copyOfSecond ? ownCopy : uid)),
    );
  });

  it("stay as they are when an equal copy is sent that no other slot was to get", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createPlainSave(SaveKind.Copies, 2, NOW);
    const teams: readonly TeamAdvice[] = await reader.read(save);
    const [first, second]: [TeamAdvice, TeamAdvice] = [getAdviceOf(teams, 0), getAdviceOf(teams, 1)];
    const [, one, equalOne]: SavedPokemon[] = save.mons;
    expect([one?.id, equalOne?.id]).toEqual([GARCHOMP, GARCHOMP]);
    expect(getUids(first.team)).toContain(one?.uid);

    const sent: TeamAdvice = exchange(first, save, one?.uid ?? "", equalOne?.uid ?? "");

    expect(getAdviceOf(await reader.read(sendTeam(save, sent)), 1)).toBe(second);
  });

  it("are chosen anew when a copy with another taste is sent", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createPlainSave(SaveKind.Copies, 2, NOW);
    const teams: readonly TeamAdvice[] = await reader.read(save);
    const [first, second]: [TeamAdvice, TeamAdvice] = [getAdviceOf(teams, 0), getAdviceOf(teams, 1)];
    const withTaste: SavedPokemon | undefined = save.mons.find(
      ({ id, taste }: SavedPokemon) => id === GARCHOMP && taste !== undefined,
    );
    const sent: TeamAdvice = exchange(first, save, getUidOf(first, GARCHOMP), withTaste?.uid ?? "");

    expect(getAdviceOf(await reader.read(sendTeam(save, sent)), 1).floors).not.toBe(second.floors);
  });

  it("are chosen anew when the player sends others", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createSaveWithCompetition();
    const teams: readonly TeamAdvice[] = await reader.read(save);
    const otherTeam: TeamAdvice = { ...getAdviceOf(teams, 0), team: getAdviceOf(teams, 1).team };

    expect(countKept(teams, await reader.read(sendTeam(save, otherTeam)))).toBe(0);
  });

  it("are chosen anew when one of two sent teams is not the recommended one", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createSaveWithCompetition();
    const teams: readonly TeamAdvice[] = await reader.read(save);
    const other: TeamAdvice = { ...getAdviceOf(teams, 1), team: getAdviceOf(teams, 2).team };
    const shown: readonly TeamAdvice[] = await reader.read(sendAll(save, [getAdviceOf(teams, 0), other]));

    // Only the one that was followed stays.
    expect(shown.map((advice: TeamAdvice) => teams.includes(advice))).toEqual([true, false, false, false]);
  });

  it("are chosen anew when at the same time anything else has changed", async () => {
    const save: PlainSave = createPlainSave(SaveKind.Many, 3, NOW, [1], 100);

    for (const [what, change] of Object.entries(OTHER_CHANGES)) {
      const reader: PatientReader = new PatientReader();
      const teams: readonly TeamAdvice[] = await reader.read(save);
      const sent: TeamAdvice = getAdviceOf(teams, 0);
      const shown: readonly TeamAdvice[] = await reader.read(change(sendTeam(save, sent)));

      expect(getAdviceOf(shown, 0)).toBe(sent);
      expect({ what, kept: getAdviceOf(shown, 2) === getAdviceOf(teams, 2) }).toEqual({ what, kept: false });
    }
  });

  it("are chosen anew on a new day, when those who went may go again", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createSaveWithCompetition();
    save.under.used = Object.fromEntries(save.mons.slice(0, 1).map(({ uid }: SavedPokemon) => [uid, 1]));
    const teams: readonly TeamAdvice[] = await reader.read(save);
    const sent: PlainSave = sendTeam(save, getAdviceOf(teams, 0));

    expect(getAdviceOf(await reader.read(sent, TOMORROW), 1)).not.toBe(getAdviceOf(teams, 1));
  });
});
