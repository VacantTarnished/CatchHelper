import type { Mock } from "vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Falls } from "../../../../src/underground/logic/floors/falls";
import type { TeamAdvice } from "../../../../src/underground/logic/recommendation/model/interfaces/teamAdvice";
import { TeamsAway } from "../../../../src/underground/logic/recommendation/teamsAway";
import { createPlainSave, packText } from "../../../testPage/saves/madeUpSaves";
import { SaveKind } from "../../../testPage/saves/model/enums/saveKind";
import type { PlainSave } from "../../../testPage/saves/model/interfaces/plainSave";
import type { SavedExpedition } from "../../../testPage/saves/model/interfaces/savedExpedition";
import { NOW, TODAY, TOMORROW } from "../../madeUp/days";
import { createDexOfShinies, LAST_OF_KALOS } from "../../madeUp/shinies";
import { PatientReader } from "./patientReader";
import { getAdviceOf, getUids, sendTeam } from "./sending";

function changeExpeditions(save: PlainSave, changes: object): PlainSave {
  const slots: SavedExpedition[] = save.under.slots.map((slot: SavedExpedition) => ({ ...slot, ...changes }));

  return { ...save, under: { ...save.under, slots } };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the teams that are away", () => {
  it("are shown in the order of the slots, running, finished or recalled", async () => {
    const save: PlainSave = createPlainSave(SaveKind.Underway, 4, NOW);
    const teams: readonly TeamAdvice[] = await new PatientReader().read(save);

    expect(teams.map(({ slot, theme }: TeamAdvice) => [slot, theme.key])).toEqual([
      [0, "crystal"],
      [1, "galleries"],
      [2, "dark"],
      [3, "flooded"],
    ]);

    for (const { bay, team, from } of save.under.slots) {
      const advice: TeamAdvice = getAdviceOf(teams, bay);
      expect(getUids(advice.team).sort()).toEqual([...team].sort());
      expect(advice.floors.start).toBe(from);
      expect(advice.floors.lowestFall).toBeGreaterThanOrEqual(from);
    }
  });

  it("are the same whatever the save says about how they end", async () => {
    const save: PlainSave = createPlainSave(SaveKind.Underway, 4, NOW);
    const teams: readonly TeamAdvice[] = await new PatientReader().read(save);
    const outcomes: object[] = [
      { res: undefined, end: undefined, recalled: undefined },
      { res: null, end: "x", recalled: "x" },
      { res: { floors: 399, at: [1, 2, 3], steps: 1, end: 5, lost: "guard", hp: {}, xp: {} }, end: 1, recalled: 1 },
      { res: { floors: 1, lz: [1, "m5", []] }, end: 9e15, recalled: null, at: [5], lm: 3, fb: 0.2 },
    ];

    for (const outcome of outcomes) {
      expect(await new PatientReader().read(changeExpeditions(save, outcome))).toEqual(teams);
    }
  });

  it("make no new advice when only that changes", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createPlainSave(SaveKind.Underway, 4, NOW);
    const teams: readonly TeamAdvice[] = await reader.read(save);

    expect(await reader.ask(JSON.stringify(changeExpeditions(save, { recalled: 5, end: 5, res: {} })))).toBe(teams);
  });

  it("stay as they were recommended, and are at once there again", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createPlainSave(SaveKind.Many, 4, NOW);
    const before: TeamAdvice = getAdviceOf(await reader.read(save), 1);
    const after: PlainSave = sendTeam(save, before);

    // Nothing had to be added later.
    expect(getAdviceOf(await reader.ask(JSON.stringify(after)), 1)).toBe(before);
    expect(getAdviceOf(await new PatientReader().read(after), 1)).toEqual(before);
    expect(getAdviceOf(await new PatientReader().readText(packText(after)), 1)).toEqual(before);
  });

  it("get an estimate of their own when the player sent others, or from another floor", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createPlainSave(SaveKind.Many, 2, NOW);
    const teams: readonly TeamAdvice[] = await reader.read(save);
    const recommended: TeamAdvice = getAdviceOf(teams, 0);
    const lower: TeamAdvice = { ...recommended, floors: { ...recommended.floors, start: 25 } };
    const others: TeamAdvice = { ...recommended, team: getAdviceOf(teams, 1).team };

    const fromLower: TeamAdvice = getAdviceOf(await reader.read(sendTeam(save, lower)), 0);
    expect(fromLower.floors.start).toBe(25);
    expect(getUids(fromLower.team)).toEqual(getUids(recommended.team));

    const ofOthers: TeamAdvice = getAdviceOf(await reader.read(sendTeam(save, others)), 0);
    expect(getUids(ofOthers.team).sort()).toEqual(getUids(others.team).sort());
    expect(ofOthers.theme).toBe(recommended.theme);
  });

  it("keep the floor they started on, also when the game doesn't offer it", async () => {
    const save: PlainSave = changeExpeditions(createPlainSave(SaveKind.Many, 2, NOW, [0], 0), { from: 60 });

    expect(getAdviceOf(await new PatientReader().read(save), 0).floors.start).toBe(60);
  });

  it("are estimated once, whatever else changes", async () => {
    const reader: PatientReader = new PatientReader();
    const estimate: Mock<Falls["calculateChances"]> = vi.spyOn(Falls.prototype, "calculateChances");
    const save: PlainSave = createPlainSave(SaveKind.UsedToday, 2, NOW, [0]);
    save.under.sent = 99;
    const teams: readonly TeamAdvice[] = await reader.read(save);
    expect(teams).toHaveLength(1);
    // Once for every floor up to the one it started on.
    const calls: number = estimate.mock.calls.length;
    expect(calls).toBeGreaterThan(0);

    const later: PlainSave = { ...save, mons: save.mons.slice(5), dex: createDexOfShinies(LAST_OF_KALOS) };
    later.under = { ...save.under, top: 400 };
    expect((await reader.read(later))[0]).toBe(teams[0]);
    expect(estimate).toHaveBeenCalledTimes(calls);
  });

  it("are shown without any expedition left, and on the next day", async () => {
    const save: PlainSave = createPlainSave(SaveKind.AllSent, 4, NOW, [1, 2]);
    const getSlots: (today: string) => Promise<number[]> = async (today: string) =>
      (await new PatientReader().read(save, today)).map(({ slot }: TeamAdvice) => slot);

    expect(await getSlots(TODAY)).toEqual([1, 2]);

    save.under.sent = 0;
    expect(await getSlots(TOMORROW)).toEqual([0, 1, 2, 3]);
  });

  it("don't become available for the other slots", async () => {
    const save: PlainSave = createPlainSave(SaveKind.Many, 4, NOW);
    const first: TeamAdvice = getAdviceOf(await new PatientReader().read(save), 0);
    // On the next day nobody counts as used, and some saves have a Pokémon in both places.
    const after: PlainSave = { ...sendTeam(save, first), mons: save.mons };
    const teams: readonly TeamAdvice[] = await new PatientReader().read(after, TOMORROW);
    const uids: string[] = teams.flatMap(({ team }: TeamAdvice) => getUids(team));

    expect(uids).toHaveLength(12);
    expect(new Set(uids).size).toBe(12);
  });

  it("make room for a new recommendation once they are collected", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createPlainSave(SaveKind.Many, 1, NOW, [0]);
    expect((await reader.read(save))[0]?.theme.key).toBe("crystal");

    save.under.slots = [];
    expect((await reader.read(save))[0]?.theme.key).toBe("volcanic");
  });

  it("come after the teams for the free slots, which don't wait for them", async () => {
    const reader: PatientReader = new PatientReader();
    await reader.read(createPlainSave(SaveKind.Underway, 4, NOW));

    expect(
      reader.shown.map((teams: readonly TeamAdvice[] | undefined) => teams?.map(({ slot }: TeamAdvice) => slot)),
    ).toEqual([[3], [0, 1, 2, 3]]);
  });

  it.each([SaveKind.Lent, SaveKind.OddExpedition])(
    "leave their slot empty, and only that one: %s",
    async (kind: SaveKind) => {
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const reader: PatientReader = new PatientReader();
      const teams: readonly TeamAdvice[] = await reader.ask(JSON.stringify(createPlainSave(kind, 3, NOW)));

      expect(teams.map(({ slot }: TeamAdvice) => slot)).toEqual([1, 2]);
    },
  );

  it("leave their slot empty when their theme is not known, and log it", async () => {
    const log: Mock<typeof console.warn> = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const save: PlainSave = changeExpeditions(createPlainSave(SaveKind.Many, 2, NOW, [0]), { theme: "brand-new" });
    const teams: readonly TeamAdvice[] = await new PatientReader().ask(JSON.stringify(save));

    expect(teams.map(({ slot }: TeamAdvice) => slot)).toEqual([1]);
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/^\[CatchHelper\] The theme of an expedition is not known/));
  });

  it("are shown when no theme of the free slots is known", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const save: PlainSave = createPlainSave(SaveKind.Many, 2, NOW, [0]);
    save.under.next = { "0": "brand-new", "1": "brand-new" };

    expect((await new PatientReader().ask(JSON.stringify(save))).map(({ slot }: TeamAdvice) => slot)).toEqual([0]);
  });

  it("keep their estimate when a raid starts", async () => {
    const reader: PatientReader = new PatientReader();
    const save: PlainSave = createPlainSave(SaveKind.Many, 4, NOW, [0]);
    const before: TeamAdvice = getAdviceOf(await reader.read(save), 0);
    const fighting: string[] = getUids(getAdviceOf(await reader.read(save), 1).team);
    const after: readonly TeamAdvice[] = await reader.read({
      ...save,
      adv: { ...save.adv, event: { raid: true } },
      road: fighting,
    });

    expect(getAdviceOf(after, 0).floors).toBe(before.floors);
    expect(getUids(getAdviceOf(after, 1).team).some((uid: string) => fighting.includes(uid))).toBe(false);
  });

  it("make the advice unreadable when working them out fails, until it is tried again", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const reader: PatientReader = new PatientReader();
    const text: string = JSON.stringify(createPlainSave(SaveKind.AllSent, 1, NOW, [0]));
    const failure: Mock<Falls["calculateChances"]> = vi
      .spyOn(Falls.prototype, "calculateChances")
      .mockRejectedValue(new Error("made up"));

    await reader.ask(text);
    failure.mockRestore();
    await reader.ask(`${text} `);
    reader.allowRetry();
    await reader.ask(text);

    expect(reader.shown.map((teams: readonly TeamAdvice[] | undefined) => teams?.length)).toEqual([
      undefined,
      undefined,
      1,
    ]);
  });

  it("don't let the advice change back and forth when only their estimate fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const reader: PatientReader = new PatientReader();
    const text: string = JSON.stringify(createPlainSave(SaveKind.Underway, 4, NOW));
    const failure: Mock<TeamsAway["getAll"]> = vi
      .spyOn(TeamsAway.prototype, "getAll")
      .mockRejectedValue(new Error("made up"));

    // The team for the free slot, then the failure, which stays with the next saves.
    await reader.readText(text);
    await reader.ask(`${text} `);
    await reader.ask(`${text}  `);

    expect(reader.shown.map((teams: readonly TeamAdvice[] | undefined) => teams?.length)).toEqual([
      1,
      undefined,
      undefined,
      undefined,
    ]);
    expect(failure).toHaveBeenCalledTimes(1);
  });
});
