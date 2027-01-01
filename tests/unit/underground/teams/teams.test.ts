import { afterEach, describe, expect, it, vi } from "vitest";
import { MOVES, SPECIES, THEMES } from "../../../../src/game/data/gameData";
import type { Move } from "../../../../src/game/data/model/interfaces/move";
import type { Species } from "../../../../src/game/data/model/interfaces/species";
import type { Theme } from "../../../../src/game/data/model/interfaces/theme";
import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import { Portions } from "../../../../src/pacing/portions";
import { Runs } from "../../../../src/underground/logic/floors/runs";
import type { FreeSlot } from "../../../../src/underground/logic/teams/model/interfaces/freeSlot";
import type { TeamRecommendation } from "../../../../src/underground/logic/teams/model/interfaces/teamRecommendation";
import { recommendTeams, sortSentTeam } from "../../../../src/underground/logic/teams/teams";
import { createOwnedPokemon } from "../../madeUp/ownedPokemon";
import { PATIENT } from "../../madeUp/patientPortions";
import {
  BLACK_KYUREM,
  BLASTOISE,
  CHARIZARD,
  DITTO,
  GARCHOMP,
  HEAT_ROTOM,
  KYUREM,
  MAGIKARP,
  MEGA_BLASTOISE,
  MEGA_CHARIZARD_X,
  PIKACHU,
  RAYQUAZA,
  RESHIRAM,
  VENUSAUR,
  WHITE_KYUREM,
  ZEKROM,
} from "../../madeUp/pokemonIds";
import { countFullTeams } from "./fullTeamCount";
import { getIds } from "../../madeUp/speciesValues";

const MEGA_GROUP: string = "mega";
const TACKLE: string = "tackle";
/** Spreads the few Pokémon of a test over the whole Pokédex. */
const SPECIES_BETWEEN: number = 15;
const MADE_UP_ROSTERS: number = 400;

function chooseTeamsFor(
  pokemon: readonly OwnedPokemon[],
  themes: readonly Theme[] = [...THEMES.values()].slice(0, 4),
  expeditionsLeft: number = themes.length,
): Promise<TeamRecommendation[]> {
  const slots: FreeSlot[] = themes.map((theme: Theme, slot: number) => ({ slot, theme }));

  return recommendTeams(pokemon, slots, expeditionsLeft, PATIENT);
}

function getIdsOfTeams(teams: readonly TeamRecommendation[]): number[][] {
  return teams.map(({ team }: TeamRecommendation) => getIds(team));
}

/** The ids of the one team that these can make, if the game would let them go together. */
async function chooseTeamOf(ids: readonly number[]): Promise<number[] | undefined> {
  const pokemon: OwnedPokemon[] = ids.map((id: number) => createOwnedPokemon(id));

  return getIdsOfTeams(await chooseTeamsFor(pokemon, [...THEMES.values()].slice(0, 1)))[0];
}

/** Every order in which a player could pick these three. */
function getOrders([one, two, three]: readonly [OwnedPokemon, OwnedPokemon, OwnedPokemon]): OwnedPokemon[][] {
  return [
    [one, two, three],
    [one, three, two],
    [two, one, three],
    [two, three, one],
    [three, one, two],
    [three, two, one],
  ];
}

function createFirstOfPokedex(count: number): OwnedPokemon[] {
  return Array.from({ length: count }, (_: unknown, index: number) => createOwnedPokemon(index + 1));
}

function getMegas(count: number): OwnedPokemon[] {
  return [...SPECIES.values()]
    .filter(({ group }: Species) => group === MEGA_GROUP)
    .slice(0, count)
    .map(({ id }: Species) => createOwnedPokemon(id));
}

/** The game's rule on two Pokémon in one team, written once more so that it doesn't rely on the code that is tested. */
function canGoTogether(one: OwnedPokemon, other: OwnedPokemon): boolean {
  const apart: number[][] = [
    [RESHIRAM, WHITE_KYUREM],
    [ZEKROM, BLACK_KYUREM],
  ];
  const ids: number[] = [one.species.id, other.species.id];
  const twice: boolean = one.species.id === other.species.id && one.shiny === other.shiny;
  const sameGroup: boolean = one.species.group !== undefined && one.species.group === other.species.group;

  return !twice && !sameGroup && !apart.some((pair: number[]) => pair.every((id: number) => ids.includes(id)));
}

/** Numbers that look random and are the same in every run (the generator of Park and Miller). The seed can't be 0. */
function* makeUpNumbers(seed: number): Generator<number, never> {
  let last: number = seed;

  for (;;) {
    last = (last * 48_271) % (2 ** 31 - 1);
    yield last;
  }
}

/** Many of the Pokémon that are kept apart, and too few others for them not to matter. */
function createScarceRoster(seed: number): OwnedPokemon[] {
  const special: number[] = [RESHIRAM, ZEKROM, KYUREM, WHITE_KYUREM, BLACK_KYUREM];
  const others: number[] = [PIKACHU, BLASTOISE, VENUSAUR, GARCHOMP, HEAT_ROTOM, MEGA_CHARIZARD_X];
  const numbers: Generator<number, never> = makeUpNumbers(seed);
  const drawNumber: (below: number) => number = (below: number) => numbers.next().value % below;

  return Array.from({ length: 3 + drawNumber(11) }, () => {
    const ids: number[] = drawNumber(4) === 0 ? others : special;

    return createOwnedPokemon(ids[drawNumber(ids.length)] ?? PIKACHU, {
      shiny: drawNumber(4) === 0,
      level: 1 + drawNumber(100),
    });
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("recommendTeams", () => {
  it("counts the guards", async () => {
    // Fire beats grass, and water beats fire. Only the guards differ between the two themes.
    const createTheme: (guard: number) => Theme = (guard: number) => ({
      key: "made-up",
      opponents: [MAGIKARP],
      guards: [guard],
    });
    const pokemon: OwnedPokemon[] = [CHARIZARD, BLASTOISE, MAGIKARP].map((id: number) => createOwnedPokemon(id));

    expect(getIdsOfTeams(await chooseTeamsFor(pokemon, [createTheme(VENUSAUR)]))[0]?.[0]).toBe(CHARIZARD);
    expect(getIdsOfTeams(await chooseTeamsFor(pokemon, [createTheme(CHARIZARD)]))[0]?.[0]).toBe(BLASTOISE);
  });

  it("takes another mega than the one that does best alone, when that helps the team more", async () => {
    // Mega Charizard is best against both together, but not needed against Venusaur next to a Charizard.
    const theme: Theme = { key: "made-up", opponents: [VENUSAUR], guards: [BLASTOISE] };
    const chooseTeamWith: (others: number[]) => Promise<number[] | undefined> = async (others: number[]) => {
      const pokemon: OwnedPokemon[] = [MEGA_CHARIZARD_X, MEGA_BLASTOISE, ...others].map((id: number) =>
        createOwnedPokemon(id),
      );

      return getIdsOfTeams(await chooseTeamsFor(pokemon, [theme]))[0];
    };

    expect(await chooseTeamWith([MAGIKARP, DITTO])).toContain(MEGA_CHARIZARD_X);
    expect(await chooseTeamWith([CHARIZARD, PIKACHU])).toContain(MEGA_BLASTOISE);
  });

  it("recommends the same team, however many copies of each Pokémon a player has", async () => {
    const ids: number[] = [...SPECIES.keys()]
      .filter((_: number, index: number) => index % SPECIES_BETWEEN === 0)
      .slice(0, 60);
    const chooseTeamsWithCopies: (theme: Theme, copyCount: number) => Promise<number[][]> = async (
      theme: Theme,
      copyCount: number,
    ) => {
      const pokemon: OwnedPokemon[] = ids.flatMap((id: number) =>
        Array.from({ length: copyCount }, () => createOwnedPokemon(id, { rank: 5 })),
      );

      return getIdsOfTeams(await chooseTeamsFor(pokemon, [theme]));
    };

    for (const theme of THEMES.values()) {
      const teams: number[][] = await chooseTeamsWithCopies(theme, 1);

      expect(teams).toHaveLength(1);
      expect({ theme: theme.key, teams: await chooseTeamsWithCopies(theme, 20) }).toEqual({ theme: theme.key, teams });
    }
  });

  it("prefers a weaker copy with its attacks to any number of stronger ones without", async () => {
    const disarmed: Set<string> = new Set(MOVES.map(({ key }: Move) => key).filter((key: string) => key !== TACKLE));
    const copies: OwnedPokemon[] = Array.from({ length: 10 }, () =>
      createOwnedPokemon(GARCHOMP, { rank: 5, switchedOffMoves: disarmed }),
    );
    const armed: OwnedPokemon = createOwnedPokemon(GARCHOMP, { rank: 4 });
    const [team]: TeamRecommendation[] = await chooseTeamsFor(
      [...copies, armed, createOwnedPokemon(PIKACHU), createOwnedPokemon(MAGIKARP)],
      [...THEMES.values()].slice(0, 1),
    );

    expect(team?.team).toContain(armed);
  });

  it("puts two of the same into a team only when one is shiny", async () => {
    const garchomps: OwnedPokemon[] = [
      createOwnedPokemon(GARCHOMP),
      createOwnedPokemon(GARCHOMP),
      createOwnedPokemon(GARCHOMP, { shiny: true }),
    ];
    const [team]: TeamRecommendation[] = await chooseTeamsFor(
      [...garchomps, createOwnedPokemon(MAGIKARP)],
      [...THEMES.values()].slice(0, 1),
    );

    expect(
      team?.team.filter(({ species }: OwnedPokemon) => species.id === GARCHOMP).map(({ shiny }: OwnedPokemon) => shiny),
    ).toHaveLength(2);
    expect(team?.team.filter(({ shiny }: OwnedPokemon) => shiny)).toHaveLength(1);
    expect(team?.team).toHaveLength(3);
  });

  it("fills every slot, however many a player has of the strongest groups", async () => {
    const garchomps: OwnedPokemon[] = Array.from({ length: 300 }, () => createOwnedPokemon(GARCHOMP, { rank: 5 }));
    const weak: OwnedPokemon[] = [MAGIKARP, 10, 13, 16].map((id: number) => createOwnedPokemon(id, { level: 1 }));
    const teams: TeamRecommendation[] = await chooseTeamsFor([...garchomps, ...getMegas(40), ...weak]);
    const uids: string[] = teams.flatMap(({ team }: TeamRecommendation) => team.map(({ uid }: OwnedPokemon) => uid));

    expect(teams.map(({ team }: TeamRecommendation) => team.length)).toEqual([3, 3, 3, 3]);
    expect(new Set(uids).size).toBe(12);

    for (const { team } of teams) {
      expect(team.filter(({ species }: OwnedPokemon) => species.id === GARCHOMP)).toHaveLength(1);
      expect(team.filter(({ species }: OwnedPokemon) => species.group === MEGA_GROUP)).toHaveLength(1);
    }
  });

  it.each([
    ["Reshiram and White Kyurem", [RESHIRAM, WHITE_KYUREM, PIKACHU]],
    ["Zekrom and Black Kyurem", [ZEKROM, BLACK_KYUREM, PIKACHU]],
    ["two forms of Kyurem", [WHITE_KYUREM, BLACK_KYUREM, PIKACHU]],
    ["Kyurem and one of its forms", [KYUREM, BLACK_KYUREM, PIKACHU]],
  ])("keeps %s apart, as the game does", async (_: string, ids: number[]) => {
    expect(await chooseTeamOf(ids)).toBeUndefined();
  });

  it.each([
    ["Reshiram and Zekrom", [RESHIRAM, ZEKROM, RAYQUAZA]],
    ["both of them and Kyurem", [RESHIRAM, ZEKROM, KYUREM]],
    ["Reshiram and Black Kyurem", [RESHIRAM, BLACK_KYUREM, PIKACHU]],
    ["Zekrom and White Kyurem", [ZEKROM, WHITE_KYUREM, PIKACHU]],
  ])("lets %s go together, as the game does", async (_: string, ids: number[]) => {
    expect((await chooseTeamOf(ids))?.sort()).toEqual([...ids].sort());
  });

  it.each([
    ["Reshiram is only allowed with plain Kyurem", [RESHIRAM, KYUREM, WHITE_KYUREM, PIKACHU]],
    ["Zekrom is only allowed with plain Kyurem", [ZEKROM, KYUREM, BLACK_KYUREM, PIKACHU]],
  ])("finds the only team when %s and the player has a fused one too", async (_: string, ids: number[]) => {
    const [dragon, kyurem, , pikachu]: number[] = ids;

    expect((await chooseTeamOf(ids))?.sort()).toEqual([pikachu, dragon, kyurem]);
  });

  it("finds the only team when plain Kyurem comes after hundreds of stronger fused ones", async () => {
    const fused: OwnedPokemon[] = Array.from({ length: 300 }, () => createOwnedPokemon(WHITE_KYUREM, { rank: 5 }));
    const others: OwnedPokemon[] = [RESHIRAM, KYUREM, PIKACHU].map((id: number) =>
      createOwnedPokemon(id, { level: 1 }),
    );
    const teams: TeamRecommendation[] = await chooseTeamsFor([...fused, ...others], [...THEMES.values()].slice(0, 1));

    expect(getIdsOfTeams(teams)[0]?.sort()).toEqual([PIKACHU, RESHIRAM, KYUREM]);
  });

  it("fills every slot, however many Kyurem of each form a player has", async () => {
    const kyurem: OwnedPokemon[] = [KYUREM, WHITE_KYUREM, BLACK_KYUREM].flatMap((id: number) =>
      Array.from({ length: 100 }, () => createOwnedPokemon(id, { rank: 5 })),
    );
    const weak: OwnedPokemon[] = [RESHIRAM, ZEKROM, MAGIKARP, 10, 13, 16, 19, 21].map((id: number) =>
      createOwnedPokemon(id, { level: 1 }),
    );

    expect((await chooseTeamsFor([...kyurem, ...weak])).map(({ team }: TeamRecommendation) => team.length)).toEqual([
      3, 3, 3, 3,
    ]);
  });

  it("makes as many full teams as the rules allow, whatever a player has of those that are kept apart", async () => {
    // Which plan is the best one doesn't matter here, and real fights for so many rosters would take long.
    vi.spyOn(Runs.prototype, "findFall").mockReturnValue(100);

    for (let seed: number = 1; seed <= MADE_UP_ROSTERS; seed++) {
      const roster: OwnedPokemon[] = createScarceRoster(seed);
      const slotCount: number = 1 + (seed % 4);
      const teams: TeamRecommendation[] = await chooseTeamsFor(roster, [...THEMES.values()].slice(0, slotCount));
      const allowed: boolean = teams.every(
        ({ team }: TeamRecommendation) => countFullTeams(team, 1, canGoTogether) > 0,
      );
      const uids: string[] = teams.flatMap(({ team }: TeamRecommendation) => team.map(({ uid }: OwnedPokemon) => uid));

      expect({ seed, count: teams.length }).toEqual({ seed, count: countFullTeams(roster, slotCount, canGoTogether) });
      expect(allowed).toBe(true);
      expect(new Set(uids).size).toBe(3 * teams.length);
    }
  });

  it("makes as many full teams as it can from fewer than 12", async () => {
    const seven: OwnedPokemon[] = [1, 4, 7, 25, 133, 143, 445].map((id: number) => createOwnedPokemon(id));
    const sizes: number[] = (await chooseTeamsFor(seven)).map(({ team }: TeamRecommendation) => team.length);

    expect(sizes.sort()).toEqual([3, 3]);
  });

  it.each([2, 3, 4])(
    "gives each of %i slots its own best team when one expedition is left, as if it were the only slot",
    async (slotCount: number) => {
      const pokemon: OwnedPokemon[] = createFirstOfPokedex(40);
      const themes: Theme[] = [...THEMES.values()].slice(0, slotCount);
      const alone: TeamRecommendation[][] = await Promise.all(
        themes.map((theme: Theme) => chooseTeamsFor(pokemon, [theme])),
      );
      const teams: TeamRecommendation[] = await chooseTeamsFor(pokemon, themes, 1);

      expect(teams.map(({ slot }: TeamRecommendation) => slot)).toEqual([...themes.keys()]);
      expect(getIdsOfTeams(teams)).toEqual(getIdsOfTeams(alone.flat()));
      expect(new Set(getIdsOfTeams(teams).flat()).size).toBeLessThan(3 * slotCount);
    },
  );

  it("gives every slot a team when three Pokémon and one expedition are left", async () => {
    const teams: TeamRecommendation[] = await chooseTeamsFor(createFirstOfPokedex(3), undefined, 1);

    expect(getIdsOfTeams(teams).map((team: number[]) => team.sort())).toEqual([
      [1, 2, 3],
      [1, 2, 3],
      [1, 2, 3],
      [1, 2, 3],
    ]);
  });

  it.each([
    [2, 2],
    [3, 2],
    [4, 2],
    [4, 3],
  ])("puts nobody into two of %i slots when %i expeditions are left", async (slotCount: number, left: number) => {
    const themes: Theme[] = [...THEMES.values()].slice(0, slotCount);
    const teams: TeamRecommendation[] = await chooseTeamsFor(createFirstOfPokedex(40), themes, left);

    expect(teams.map(({ slot }: TeamRecommendation) => slot)).toEqual([...themes.keys()]);
    expect(getIdsOfTeams(teams).map((team: number[]) => team.length)).toEqual(themes.map(() => 3));
    expect(new Set(getIdsOfTeams(teams).flat()).size).toBe(3 * slotCount);
  });

  it("gives the slots that go without an expedition only those whom the others leave", async () => {
    const strong: number[] = [GARCHOMP, RAYQUAZA, CHARIZARD, BLASTOISE, VENUSAUR, HEAT_ROTOM];
    const weak: OwnedPokemon[] = createFirstOfPokedex(40)
      .filter(({ species }: OwnedPokemon) => !strong.includes(species.id))
      .map((pokemon: OwnedPokemon) => ({ ...pokemon, level: 1, shownLevel: 1 }));
    const pokemon: OwnedPokemon[] = [...strong.map((id: number) => createOwnedPokemon(id)), ...weak];
    const strongInTeams: number[] = getIdsOfTeams(await chooseTeamsFor(pokemon, undefined, 2)).map(
      (team: number[]) => team.filter((id: number) => strong.includes(id)).length,
    );

    expect(strongInTeams.sort()).toEqual([0, 0, 3, 3]);
  });

  it("leaves a slot empty only when too few Pokémon are left for it", async () => {
    expect(await chooseTeamsFor(createFirstOfPokedex(11), undefined, 2)).toHaveLength(3);
    expect(await chooseTeamsFor(createFirstOfPokedex(8), undefined, 2)).toHaveLength(2);
    expect(await chooseTeamsFor(createFirstOfPokedex(5), undefined, 2)).toHaveLength(1);
  });

  it("recommends nobody when no expedition is left", async () => {
    expect(await chooseTeamsFor(createFirstOfPokedex(40), undefined, 0)).toEqual([]);
  });

  it("stops when nobody waits for the teams any more", async () => {
    const outdated: AbortController = new AbortController();
    const slots: FreeSlot[] = [...THEMES.values()].map((theme: Theme, slot: number) => ({ slot, theme }));
    const teams: Promise<TeamRecommendation[]> = recommendTeams(
      [createOwnedPokemon(GARCHOMP)],
      slots,
      slots.length,
      new Portions(outdated.signal),
    );
    outdated.abort();

    await expect(teams).rejects.toThrow();
  });
});

describe("sortSentTeam", () => {
  it("gives the order of the recommendation in whatever order they were picked, also for two equally strong ones", async () => {
    const orders: OwnedPokemon[][] = getOrders([
      createOwnedPokemon(GARCHOMP),
      createOwnedPokemon(MAGIKARP),
      createOwnedPokemon(GARCHOMP, { shiny: true }),
    ]);

    for (const theme of THEMES.values()) {
      const [recommended]: TeamRecommendation[] = await chooseTeamsFor(orders[0] ?? [], [theme]);
      expect(recommended?.team).toHaveLength(3);

      for (const order of orders) {
        expect((await chooseTeamsFor(order, [theme]))[0]?.team).toEqual(recommended?.team);
        expect(await sortSentTeam(order, theme, PATIENT)).toEqual(recommended?.team);
      }
    }
  });
});
