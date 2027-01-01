import type { Mock } from "vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FIRST_FLOOR } from "../../../../src/game/data/gameData";
import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import { ThemeOpponents } from "../../../../src/underground/logic/quickLook/themeOpponents";
import type { SlotSearch } from "../../../../src/underground/logic/recommendation/model/interfaces/slotSearch";
import type { TeamAdvice } from "../../../../src/underground/logic/recommendation/model/interfaces/teamAdvice";
import type { UndergroundAdvice } from "../../../../src/underground/logic/recommendation/model/types/undergroundAdvice";
import { UndergroundAdvisor } from "../../../../src/underground/logic/recommendation/recommendation";
import type { TeamRecommendation } from "../../../../src/underground/logic/teams/model/interfaces/teamRecommendation";
import {
  getExpeditionsPerDay,
  packText,
  createPlainSave,
  createSaveText,
  TEAM_SIZE,
} from "../../../testPage/saves/madeUpSaves";
import type { PlainSave } from "../../../testPage/saves/model/interfaces/plainSave";
import type { SavedPokemon } from "../../../testPage/saves/model/interfaces/savedPokemon";
import { SaveKind } from "../../../testPage/saves/model/enums/saveKind";
import { NOW, TODAY } from "../../madeUp/days";
import type { SavedChange } from "../../madeUp/model/interfaces/savedChange";
import { POKEMON_CHANGES } from "../../madeUp/pokemonChanges";
import { METAGROSS, PIKACHU } from "../../madeUp/pokemonIds";
import { getAllTeams } from "./allTeams";
import { LOOT_LOSS } from "./lootLoss";
import type { Member } from "./model/interfaces/member";
import type { SaveWithPokemon } from "./model/types/saveWithPokemon";
import { getUids } from "./sending";

// Far more than it takes, so that a slow computer doesn't fail. It finds only a mistake that makes it many times slower.
// It takes about 400 on the lead developer's computer and 1100 in the pipeline.
const MOST_MILLISECONDS: number = 3000;
/** The ids that the game gives its megas. */
const MEGA_IDS_FROM: number = 70_000;
const MEGA_IDS_TO: number = 80_000;

/** Of a Pokémon only these make no team another one. Where it is from decides who may go, and whoever may not is no part of the situation. */
const WITHOUT_EFFECT: readonly string[] = ["xp", "homeRegion"];

async function chooseTeamsFor(text: string | null): Promise<readonly TeamRecommendation[] | undefined> {
  const advice: UndergroundAdvice | undefined = await new UndergroundAdvisor(ignoreMoreAdvice).getAdvice(
    text,
    TODAY,
    LOOT_LOSS,
  );

  return getAllTeams(advice);
}

function getSpeciesIn(teams: readonly TeamRecommendation[] | undefined): number[] {
  return (teams ?? []).flatMap(({ team }: TeamRecommendation) => team.map(({ species }: OwnedPokemon) => species.id));
}

function getAllUids(advice: UndergroundAdvice | undefined): string[] {
  return (getAllTeams(advice) ?? []).flatMap(({ team }: TeamAdvice) => getUids(team));
}

function getStarts(advice: UndergroundAdvice | undefined): number[] {
  return (getAllTeams(advice) ?? []).map(({ floors }: TeamAdvice) => floors.start);
}

function chooseTeamsOfKind(kind: SaveKind, slotCount: number = 4): Promise<readonly TeamRecommendation[] | undefined> {
  return chooseTeamsFor(createSaveText(kind, slotCount, NOW));
}

function isMega({ id }: Member): boolean {
  return id > MEGA_IDS_FROM && id < MEGA_IDS_TO;
}

function hasAtMostOne(team: readonly Member[], isMeant: (member: Member) => boolean): boolean {
  const [, second]: Member[] = team.filter(isMeant);

  return second === undefined;
}

/** A shiny one and a plain one of the same Pokémon count as two. */
function hasNobodyTwice(team: readonly Member[]): boolean {
  return new Set(team.map(({ id, shiny }: Member) => `${id} ${shiny}`)).size === TEAM_SIZE;
}

/** None of these saves has an expedition, so everything is in the first advice. */
function ignoreMoreAdvice(): void {
  return undefined;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("UndergroundAdvisor", () => {
  it("recommends three for every free slot, and nobody twice", async () => {
    const teams: readonly TeamRecommendation[] = (await chooseTeamsOfKind(SaveKind.Many)) ?? [];
    const uids: string[] = teams.flatMap(({ team }: TeamRecommendation) => getUids(team));

    expect(teams.map(({ theme }: TeamRecommendation) => theme.key)).toEqual([
      "crystal",
      "galleries",
      "dark",
      "flooded",
    ]);
    expect(uids).toHaveLength(12);
    expect(new Set(uids).size).toBe(12);
  });

  it("says the same for the packed form", async () => {
    expect(await chooseTeamsOfKind(SaveKind.Packed)).toEqual(await chooseTeamsOfKind(SaveKind.Many));
  });

  it("doesn't count on attacks that the player has switched off", async () => {
    const save: PlainSave = createPlainSave(SaveKind.SwitchedOff, 1, NOW);
    const switchedOn: SavedPokemon[] = save.mons.map((pokemon: SavedPokemon) => ({ ...pokemon, ban: undefined }));

    expect(getSpeciesIn(await chooseTeamsFor(JSON.stringify(save)))).not.toContain(METAGROSS);
    expect(getSpeciesIn(await chooseTeamsFor(packText(save)))).not.toContain(METAGROSS);
    expect(getSpeciesIn(await chooseTeamsFor(JSON.stringify({ ...save, mons: switchedOn })))).toContain(METAGROSS);
  });

  it("skips a slot with an expedition that it doesn't understand", async () => {
    const save: PlainSave = createPlainSave(SaveKind.OddExpedition, 2, NOW);

    expect((await chooseTeamsFor(packText(save)))?.map(({ slot }: TeamRecommendation) => slot)).toEqual([1]);
  });

  it("skips a slot whose theme it doesn't know", async () => {
    const save: PlainSave = createPlainSave(SaveKind.Many, 2, NOW);
    save.under.next["0"] = "brand-new";

    expect((await chooseTeamsFor(JSON.stringify(save)))?.map(({ slot }: TeamRecommendation) => slot)).toEqual([1]);
  });

  it("follows the game's rules on who may be in one team", async () => {
    const getMembers: (kind: SaveKind) => Promise<Member[][]> = async (kind: SaveKind) =>
      (await chooseTeamsOfKind(kind))?.map(({ team }: TeamRecommendation) =>
        team.map(({ species, shiny }: OwnedPokemon) => ({ id: species.id, shiny })),
      ) ?? [];
    const megas: Member[][] = await getMembers(SaveKind.Megas);
    const twins: Member[][] = await getMembers(SaveKind.Twins);
    const legendaries: Member[][] = await getMembers(SaveKind.Legendaries);
    const kyurems: Set<number> = new Set([646, 64601, 64602]);

    expect([megas, twins, legendaries].map((teams: Member[][]) => teams.length)).toEqual([4, 2, 3]);
    expect(megas.every((team: Member[]) => hasAtMostOne(team, isMega))).toBe(true);
    expect(twins.every(hasNobodyTwice)).toBe(true);
    expect(legendaries.every((team: Member[]) => hasAtMostOne(team, ({ id }: Member) => kyurems.has(id)))).toBe(true);
  });

  it("knows how many expeditions the game allows for every number of slots", async () => {
    for (const slotCount of [1, 2, 3, 4]) {
      const save: PlainSave = createPlainSave(SaveKind.Many, slotCount, NOW);
      save.under.sent = getExpeditionsPerDay(slotCount) - 1;
      expect(await chooseTeamsFor(JSON.stringify(save))).toHaveLength(slotCount);

      save.under.sent += 1;
      expect(await chooseTeamsFor(JSON.stringify(save))).toEqual([]);
    }
  });

  it("says that it can't read the game when it knows none of the themes", async () => {
    const save: PlainSave = createPlainSave(SaveKind.Many, 2, NOW);
    save.under.next = { "0": "brand-new" };

    expect(await chooseTeamsFor(JSON.stringify(save))).toBeUndefined();

    save.under.sent = 99;
    expect(await chooseTeamsFor(JSON.stringify(save))).toEqual([]);
  });

  it("logs once why it can't read the save, without anything from it", async () => {
    const log: Mock<typeof console.warn> = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);
    const save: SaveWithPokemon<string> = { ...createPlainSave(SaveKind.Few, 1, NOW), mons: "secret" };

    await advisor.getAdvice(JSON.stringify(save), TODAY, LOOT_LOSS);
    await advisor.getAdvice(JSON.stringify({ ...save, money: 5 }), TODAY, LOOT_LOSS);

    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/^\[CatchHelper\] The save can't be read: its list of Pokémon/),
    );
    expect(JSON.stringify(log.mock.calls)).not.toContain("secret");
  });

  it("leaves out who fights in a raid, and chooses anew when the raid starts, ends or gets another team", async () => {
    const fighting: PlainSave = createPlainSave(SaveKind.Fighting, 1, NOW);
    const over: PlainSave = { ...fighting, adv: { ...fighting.adv, event: null } };
    const withOthers: PlainSave = { ...fighting, road: fighting.mons.slice(3, 6).map(({ uid }: SavedPokemon) => uid) };
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);

    for (const save of [over, fighting, withOthers, over]) {
      const isInRaid: boolean = save.adv.event !== null;
      const uids: string[] = getAllUids(await advisor.getAdvice(JSON.stringify(save), TODAY, LOOT_LOSS));

      expect(uids).toHaveLength(TEAM_SIZE);
      expect(uids.some((uid: string) => save.road.includes(uid))).toBe(!isInRaid);
    }
  });

  it("knows all that the player owns, also those who fight, and also when that changes nothing in the advice", async () => {
    const save: PlainSave = createPlainSave(SaveKind.Fighting, 1, NOW);
    const stronger: SavedPokemon[] = save.mons.map((pokemon: SavedPokemon) =>
      save.road.includes(pokemon.uid) ? { ...pokemon, level: 120 } : pokemon,
    );
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);
    const advice: UndergroundAdvice | undefined = await advisor.getAdvice(JSON.stringify(save), TODAY, LOOT_LOSS);
    expect(getUids(advisor.getOwnedPokemon())).toEqual(save.mons.map(({ uid }: SavedPokemon) => uid));

    expect(await advisor.getAdvice(JSON.stringify({ ...save, mons: stronger }), TODAY, LOOT_LOSS)).toBe(advice);
    expect(advisor.getOwnedPokemon().map(({ shownLevel }: OwnedPokemon) => shownLevel)).toEqual(
      stronger.map(({ level }: SavedPokemon) => level),
    );

    await advisor.getAdvice("{", TODAY, LOOT_LOSS);
    expect(advisor.getOwnedPokemon()).toEqual([]);
  });

  it("recommends whoever is left when too few don't fight for full teams", async () => {
    const save: PlainSave = createPlainSave(SaveKind.Fighting, 4, NOW);
    const everyone: string[] = save.mons.map(({ uid }: SavedPokemon) => uid);

    expect((await chooseTeamsFor(JSON.stringify(save)))?.map(({ team }: TeamRecommendation) => team.length)).toEqual(
      (await chooseTeamsFor(JSON.stringify({ ...save, mons: save.mons.slice(3), road: [] })))?.map(
        ({ team }: TeamRecommendation) => team.length,
      ),
    );
    expect(await chooseTeamsFor(JSON.stringify({ ...save, road: everyone }))).toEqual([]);
  });

  it("says so and logs it when choosing fails, and tries again only when the situation changes or it is told to", async () => {
    const log: Mock<typeof console.warn> = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);
    const text: string | null = createSaveText(SaveKind.Few, 1, NOW);
    const error: Error = new Error("made up");
    const failure: Mock<ThemeOpponents["calculateWins"]> = vi
      .spyOn(ThemeOpponents.prototype, "calculateWins")
      .mockImplementation(() => {
        throw error;
      });

    // The game writes its save every few seconds, mostly without a change that matters.
    for (const sameSituation of [text, text, `${text} `, `${text}  `]) {
      expect(await advisor.getAdvice(sameSituation, TODAY, LOOT_LOSS)).toEqual({ readable: false });
    }

    expect(failure).toHaveBeenCalledTimes(1);
    expect(await advisor.getAdvice(createSaveText(SaveKind.Many, 1, NOW), TODAY, LOOT_LOSS)).toEqual({
      readable: false,
    });
    expect(failure).toHaveBeenCalledTimes(2);
    expect(await advisor.getAdvice(text, TODAY, LOOT_LOSS)).toEqual({ readable: false });
    expect(failure).toHaveBeenCalledTimes(3);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith("[CatchHelper] Working out the teams has failed.", error);

    failure.mockRestore();
    expect(await advisor.getAdvice(`${text} `, TODAY, LOOT_LOSS)).toEqual({ readable: false });
    advisor.allowRetry();
    expect(await advisor.getAdvice(`${text} `, TODAY, LOOT_LOSS)).toMatchObject({
      readable: true,
      recommended: [{ slot: 0 }],
      away: [],
    });
  });

  it("works nothing out again that didn't fail when it is told to try again", async () => {
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);
    const text: string | null = createSaveText(SaveKind.Few, 1, NOW);
    const first: UndergroundAdvice | undefined = await advisor.getAdvice(text, TODAY, LOOT_LOSS);
    advisor.allowRetry();

    expect(await advisor.getAdvice(text, TODAY, LOOT_LOSS)).toBe(first);
  });

  it("tells for which slots it looks for teams, and only while it does", async () => {
    const searches: (SlotSearch | undefined)[] = [];
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice, () => {
      searches.push(advisor.getSearch());
    });

    await advisor.getAdvice(createSaveText(SaveKind.NewTheme, 3, NOW, [2]), TODAY, LOOT_LOSS);
    expect(searches).toEqual([{ searchedSlots: [1] }]);
    expect(advisor.getSearch()).toBeUndefined();

    await advisor.getAdvice(createSaveText(SaveKind.AllSent, 3, NOW), TODAY, LOOT_LOSS);
    await advisor.getAdvice(createSaveText(SaveKind.NewThemes, 3, NOW), TODAY, LOOT_LOSS);
    await advisor.getAdvice(createSaveText(SaveKind.Broken, 3, NOW), TODAY, LOOT_LOSS);
    expect(searches).toHaveLength(1);
  });

  it("reads another save after one that can't be read", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);

    expect(await advisor.getAdvice(createSaveText(SaveKind.Broken, 1, NOW), TODAY, LOOT_LOSS)).toEqual({
      readable: false,
    });
    expect(await advisor.getAdvice(createSaveText(SaveKind.Few, 1, NOW), TODAY, LOOT_LOSS)).toMatchObject({
      readable: true,
    });
  });

  it("ends in the middle of the work when it is stopped", async () => {
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);
    const work: Mock<ThemeOpponents["calculateWins"]> = vi.spyOn(ThemeOpponents.prototype, "calculateWins");
    const text: string | null = createSaveText(SaveKind.Many, 4, NOW);
    const advice: Promise<UndergroundAdvice | undefined> = advisor.getAdvice(text, TODAY, LOOT_LOSS);
    await vi.waitFor(() => {
      expect(work).toHaveBeenCalled();
    });

    advisor.stop();
    expect(await advice).toBeUndefined();
    const doneUntilStopped: number = work.mock.calls.length;
    await new Promise<void>((resolve: () => void) => {
      setTimeout(resolve, 100);
    });
    expect(work).toHaveBeenCalledTimes(doneUntilStopped);
    work.mockRestore();
  });

  it("leaves out a slot that can't get three", async () => {
    expect(await chooseTeamsOfKind(SaveKind.One)).toEqual([]);
    expect((await chooseTeamsOfKind(SaveKind.Few, 2))?.map(({ team }: TeamRecommendation) => team.length)).toEqual([3]);
  });

  it("names the slots without a team only when too few Pokémon are the reason", async () => {
    for (const [kind, slots, busy, expected] of [
      [SaveKind.Few, 2, [], [0]],
      [SaveKind.One, 3, [], [0, 1, 2]],
      [SaveKind.UsedToday, 2, [], [0, 1]],
      [SaveKind.Many, 4, [], []],
      // Away, and without a theme that is known.
      [SaveKind.Few, 3, [2], [0, 1]],
      [SaveKind.NewTheme, 2, [], []],
      // No expedition is left.
      [SaveKind.AllSent, 2, [], []],
    ] as const) {
      const advice: UndergroundAdvice | undefined = await new UndergroundAdvisor(ignoreMoreAdvice).getAdvice(
        createSaveText(kind, slots, NOW, [...busy]),
        TODAY,
        LOOT_LOSS,
      );

      expect(advice, kind).toMatchObject({ slotsWithoutTeam: expected });
    }
  });

  it("ignores who was put into a slot but not sent", async () => {
    const save: PlainSave = createPlainSave(SaveKind.Many, 4, NOW);
    const teams: readonly TeamRecommendation[] | undefined = await chooseTeamsFor(JSON.stringify(save));
    const picked: string[] = getUids(teams?.[0]?.team ?? []);
    save.eventTeams = { "under:0": picked.slice(0, 1), "under:1": picked };

    expect(picked).toHaveLength(3);
    expect(await chooseTeamsFor(JSON.stringify(save))).toEqual(teams);
    expect(await chooseTeamsFor(packText(save))).toEqual(teams);
  });

  it("recommends nothing without Pokémon, without expeditions, or when all went today", async () => {
    expect(await chooseTeamsOfKind(SaveKind.None)).toEqual([]);
    expect(await chooseTeamsOfKind(SaveKind.AllSent)).toEqual([]);
    expect(await chooseTeamsOfKind(SaveKind.UsedToday)).toEqual([]);
    expect(await chooseTeamsOfKind(SaveKind.UsedYesterday)).toHaveLength(4);
  });

  it("says when it can't read the save", async () => {
    expect(await chooseTeamsOfKind(SaveKind.Broken)).toBeUndefined();
    expect(await chooseTeamsOfKind(SaveKind.Missing)).toBeUndefined();
  });

  it("chooses again only when something that matters has changed", async () => {
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);
    const save: PlainSave = createPlainSave(SaveKind.Few, 1, NOW);
    const [pokemon]: SavedPokemon[] = save.mons;
    const first: UndergroundAdvice | undefined = await advisor.getAdvice(JSON.stringify(save), TODAY, LOOT_LOSS);

    expect(await advisor.getAdvice(JSON.stringify(save), TODAY, LOOT_LOSS)).toBe(first);
    expect(await advisor.getAdvice(JSON.stringify({ ...save, money: 5 }), TODAY, LOOT_LOSS)).toBe(first);

    if (pokemon !== undefined) {
      pokemon.xp += 10;
      expect(await advisor.getAdvice(JSON.stringify(save), TODAY, LOOT_LOSS)).toBe(first);

      pokemon.rank = 2;
      expect(await advisor.getAdvice(JSON.stringify(save), TODAY, LOOT_LOSS)).not.toBe(first);
    }
  });

  it("chooses again when the player's record opens another floor to start on, and only then", async () => {
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);
    const getAdviceWith: (record: number) => Promise<UndergroundAdvice | undefined> = (record: number) =>
      advisor.getAdvice(createSaveText(SaveKind.Few, 1, NOW, [], record), TODAY, LOOT_LOSS);
    const below: UndergroundAdvice | undefined = await getAdviceWith(30);

    expect(await getAdviceWith(49)).toBe(below);
    expect(await getAdviceWith(50)).not.toBe(below);
  });

  it("recommends the same teams whatever floors a run can start on, and only an open one", async () => {
    const open: UndergroundAdvice | undefined = await new UndergroundAdvisor(ignoreMoreAdvice).getAdvice(
      createSaveText(SaveKind.Many, 2, NOW),
      TODAY,
      LOOT_LOSS,
    );
    const closed: UndergroundAdvice | undefined = await new UndergroundAdvisor(ignoreMoreAdvice).getAdvice(
      createSaveText(SaveKind.Many, 2, NOW, [], 0),
      TODAY,
      LOOT_LOSS,
    );

    expect(closed).toMatchObject({ recommended: [{ floors: { start: 1 } }, { floors: { start: 1 } }] });
    expect(getAllUids(closed)).toEqual(getAllUids(open));
    expect(getStarts(open).every((start: number) => start > FIRST_FLOOR)).toBe(true);
  });

  it("keeps the teams when only the loot changes that a start may cost, and works out their floors again", async () => {
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);
    const text: string | null = createSaveText(SaveKind.Many, 4, NOW);
    const careful: UndergroundAdvice | undefined = await advisor.getAdvice(text, TODAY, 2);
    const quick: UndergroundAdvice | undefined = await advisor.getAdvice(text, TODAY, 10);
    const [carefulStarts, quickStarts]: [number[], number[]] = [getStarts(careful), getStarts(quick)];

    expect(getAllUids(quick)).toEqual(getAllUids(careful));
    expect(quickStarts).not.toEqual(carefulStarts);
    expect(quickStarts.every((start: number, index: number) => start >= (carefulStarts[index] ?? 0))).toBe(true);
    expect(await advisor.getAdvice(text, TODAY, 10)).toBe(quick);
  });

  it.each(Object.entries(POKEMON_CHANGES))(
    "knows whether the %s of a Pokémon matters",
    async (field: string, change: SavedChange) => {
      const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);
      const plain: Pick<SavedPokemon, "level" | "shiny"> = { level: 100, shiny: false };
      const mons: SavedPokemon[] = createPlainSave(SaveKind.Few, 1, NOW).mons.map((pokemon: SavedPokemon) => ({
        ...pokemon,
        ...plain,
      }));
      const changing: Partial<SavedPokemon> = { ...mons[0], ...plain };
      const shiny: Partial<SavedPokemon> = { ...mons[1], id: PIKACHU, shiny: true };
      const save: SaveWithPokemon<Partial<SavedPokemon>[]> = {
        ...createPlainSave(SaveKind.Few, 1, NOW),
        mons: [changing, shiny, ...mons.slice(2)],
      };
      const changed: SaveWithPokemon<Partial<SavedPokemon>[]> = {
        ...save,
        mons: [{ ...changing, ...change.pokemon }, ...save.mons.slice(1)],
        ...change.save,
      };

      const first: UndergroundAdvice | undefined = await advisor.getAdvice(JSON.stringify(save), TODAY, LOOT_LOSS);
      const second: UndergroundAdvice | undefined = await advisor.getAdvice(JSON.stringify(changed), TODAY, LOOT_LOSS);

      expect(second !== first).toBe(!WITHOUT_EFFECT.includes(field));
    },
  );

  it("chooses again on a new day, when everyone may go again", async () => {
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);
    const text: string | null = createSaveText(SaveKind.UsedToday, 1, NOW);

    expect(await advisor.getAdvice(text, TODAY, LOOT_LOSS)).toEqual({
      readable: true,
      recommended: [],
      slotsWithoutTeam: [0],
      away: [],
    });
    expect(await advisor.getAdvice(text, "2026-12-28", LOOT_LOSS)).toMatchObject({
      recommended: [{ theme: { key: "crystal" } }],
    });
  });

  it("drops the teams of a situation that is over before they are chosen", async () => {
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);
    const outdated: Promise<UndergroundAdvice | undefined> = advisor.getAdvice(
      createSaveText(SaveKind.Many, 4, NOW),
      TODAY,
      LOOT_LOSS,
    );
    const current: Promise<UndergroundAdvice | undefined> = advisor.getAdvice(
      createSaveText(SaveKind.Few, 1, NOW),
      TODAY,
      LOOT_LOSS,
    );

    expect(await outdated).toBeUndefined();
    expect(await current).toMatchObject({ recommended: [{ slot: 0 }] });
  });

  it("goes on choosing when the save changes meanwhile without a difference that matters", async () => {
    const advisor: UndergroundAdvisor = new UndergroundAdvisor(ignoreMoreAdvice);
    const save: PlainSave = createPlainSave(SaveKind.Many, 4, NOW);
    const steps: Mock<typeof ThemeOpponents.get> = vi.spyOn(ThemeOpponents, "get");
    await chooseTeamsFor(JSON.stringify(save));
    const stepsOfOneChoice: number = steps.mock.calls.length;
    steps.mockClear();
    const first: Promise<UndergroundAdvice | undefined> = advisor.getAdvice(JSON.stringify(save), TODAY, LOOT_LOSS);

    // The first call is choosing by now, or has the teams already.
    await new Promise<void>((resolve: () => void) => setTimeout(resolve, 60));
    const second: Promise<UndergroundAdvice | undefined> = advisor.getAdvice(
      JSON.stringify({ ...save, money: 5 }),
      TODAY,
      LOOT_LOSS,
    );

    // Only the newest call answers, with the teams that were being chosen for the first one.
    expect(await second).toMatchObject({ readable: true, recommended: [{}, {}, {}, {}] });
    expect(await first).toBeUndefined();
    expect(steps).toHaveBeenCalledTimes(stepsOfOneChoice);
  });

  it("is quick with thousands of Pokémon", async () => {
    const text: string | null = createSaveText(SaveKind.Many, 4, NOW);
    const start: number = performance.now();
    await chooseTeamsFor(text);

    expect(performance.now() - start).toBeLessThan(MOST_MILLISECONDS);
  });
});
