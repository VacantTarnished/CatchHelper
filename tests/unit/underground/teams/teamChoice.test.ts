import type { Mock } from "vitest";
import { describe, expect, it, vi } from "vitest";
import { createTeamMember } from "../../../../src/fights/fighters";
import { UNDERGROUND_FIGHT } from "../../../../src/fights/fightKinds";
import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import { Portions } from "../../../../src/pacing/portions";
import { canBeTogether } from "../../../../src/teams/teamRules";
import { findMostFullTeams } from "../../../../src/underground/logic/teams/fullTeams";
import type { Finalist } from "../../../../src/underground/logic/teams/model/interfaces/finalist";
import type { Plan } from "../../../../src/underground/logic/teams/model/types/plan";
import { calculateCost } from "../../../../src/underground/logic/teams/team";
import { findPlans } from "../../../../src/underground/logic/teams/teamChoice";
import { getEntryAt } from "../../../../src/lists/entryAt";
import { TEAM_SIZE } from "../../../testPage/saves/madeUpSaves";
import { createOwnedPokemon } from "../../madeUp/ownedPokemon";
import { PATIENT } from "../../madeUp/patientPortions";
import { countFullTeams } from "./fullTeamCount";
import type { IdAndGroup } from "./model/types/idAndGroup";

const MADE_UP_ROUNDS: number = 40;
/** Each of the nine Pokémon with a rule of their own is there or not. */
const SCARCE_ROUNDS: number = 2 ** 9;
/** Of the made-up Pokémon the first ones are megas. */
const LAST_MEGA_ID: number = 2;

/** A finalist with made-up wins, so that the best choice is known: for each slot a list with one for each opponent. */
function createFinalist(id: number, wins: number[][], group: string = String(id)): Finalist {
  const pokemon: OwnedPokemon = createOwnedPokemon(id);

  return {
    pokemon,
    fighter: createTeamMember(pokemon, UNDERGROUND_FIGHT),
    group,
    wins: wins.map((slot: number[]) => Float64Array.from(slot)),
  };
}

/** Every opponent counts the same. */
function createWeightsFor(finalists: readonly Finalist[], slotCount: number): Float64Array[] {
  return Array.from({ length: slotCount }, (_: unknown, slot: number) => {
    const opponentCount: number = finalists[0]?.wins[slot]?.length ?? 1;

    return new Float64Array(opponentCount).fill(1 / opponentCount);
  });
}

/** The teams that cost least by the quick look. */
async function chooseCheapestTeams(
  finalists: readonly Finalist[],
  weights: readonly Float64Array[],
  teamLimit: number,
): Promise<Plan> {
  return getEntryAt(await findPlans(finalists, weights, teamLimit, PATIENT), 0);
}

async function chooseIds(finalists: Finalist[], slotCount: number, teamLimit: number = slotCount): Promise<number[][]> {
  const teams: Plan = await chooseCheapestTeams(finalists, createWeightsFor(finalists, slotCount), teamLimit);

  return teams.map((team: readonly Finalist[]) => team.map(({ pokemon }: Finalist) => pokemon.species.id));
}

/** The sum of the logarithms of what the slots cost, which the choice makes as small as it can. */
function calculateTotalCost(teams: readonly (readonly Finalist[])[], weights: readonly Float64Array[]): number {
  const costs: number[] = teams.map((team: readonly Finalist[], slot: number) => {
    const nobody: Float64Array = new Float64Array(weights[slot]?.length ?? 0);
    const together: Float64Array = nobody.map((_: number, index: number) =>
      team.reduce((sum: number, { wins }: Finalist) => sum + (wins[slot]?.[index] ?? 0), 0),
    );

    return Math.log(calculateCost(nobody, together, weights[slot] ?? nobody));
  });

  return costs.reduce((sum: number, cost: number) => sum + cost, 0);
}

/** Every way to fill all teams, found the slow way: it calls itself for the rest of the Pokémon, once for every team that one could join. */
function findAllFullTeams(finalists: readonly Finalist[], teams: Finalist[][]): Finalist[][][] {
  const [first, ...rest]: readonly Finalist[] = finalists;

  if (first === undefined) {
    return teams.every((team: Finalist[]) => team.length === TEAM_SIZE) ? [teams] : [];
  }

  const withFirst: Finalist[][][] = teams.flatMap((team: Finalist[], slot: number) => {
    const allowed: boolean = team.length < TEAM_SIZE && team.every((member: Finalist) => canBeTogether(member, first));

    return allowed ? findAllFullTeams(rest, teams.with(slot, [...team, first])) : [];
  });

  return [...findAllFullTeams(rest, teams), ...withFirst];
}

/** What the best teams cost, found the slow way. */
function calculateLowestCost(finalists: readonly Finalist[], slotCount: number): number {
  const weights: Float64Array[] = createWeightsFor(finalists, slotCount);
  const emptyTeams: Finalist[][] = Array.from({ length: slotCount }, (): Finalist[] => []);

  return Math.min(
    ...findAllFullTeams(finalists, emptyTeams).map((teams: Finalist[][]) => calculateTotalCost(teams, weights)),
  );
}

async function calculateCostOfChoice(finalists: readonly Finalist[], slotCount: number): Promise<number> {
  const weights: Float64Array[] = createWeightsFor(finalists, slotCount);

  return calculateTotalCost(await chooseCheapestTeams(finalists, weights, slotCount), weights);
}

/** For tests in which only matters who is in a team. */
function sortNumbers(teams: readonly number[][]): number[][] {
  return teams.map((team: number[]) => team.toSorted((one: number, other: number) => one - other));
}

/** Every bit of the round says whether one of them is there, so that all rounds together have every choice. */
function isTaken(round: number, index: number): boolean {
  return (round >> index) % 2 > 0;
}

/** Rosters of the few Pokémon with a rule of their own and some without, so that the rules decide how many teams there are. */
function createScarceRoster(round: number): Finalist[] {
  const special: IdAndGroup[] = [
    [643, "643"],
    [643, "643 shiny"],
    [644, "644"],
    [64601, "kyurem"],
    [64602, "kyurem"],
    [64602, "kyurem"],
    [646, "kyurem"],
    [70061, "mega"],
    [70062, "mega"],
  ];
  const chosen: IdAndGroup[] = special.filter((_: IdAndGroup, index: number) => isTaken(round, index));
  const others: IdAndGroup[] = Array.from({ length: round % 5 }, (_: unknown, index: number): IdAndGroup => [
    index + 1,
    String(index + 1),
  ]);

  return [...chosen, ...others]
    .slice(0, 9)
    .map(([id, group]: IdAndGroup, index: number) =>
      createFinalist(id, [[1 + index], [9 - index], [1 + (index % 3)]], group),
    );
}

describe("findPlans", () => {
  it("takes the best three, the strongest first", async () => {
    const four: Finalist[] = [
      createFinalist(1, [[1]]),
      createFinalist(2, [[5]]),
      createFinalist(3, [[3]]),
      createFinalist(4, [[4]]),
    ];

    expect(await chooseIds(four, 1)).toEqual([[2, 4, 3]]);
  });

  it("puts three that cover each other's weaknesses before three stronger ones that share one", async () => {
    const strong: Finalist[] = [1, 2, 3].map((id: number) => createFinalist(id, [[9, 9, 0.1]]));
    const covering: Finalist[] = [
      createFinalist(4, [[5, 1, 1]]),
      createFinalist(5, [[1, 5, 1]]),
      createFinalist(6, [[1, 1, 5]]),
    ];

    expect((await chooseIds(strong, 1))[0]?.sort()).toEqual([1, 2, 3]);
    expect((await chooseIds([...strong, ...covering], 1))[0]).toContain(6);
    expect(calculateTotalCost([covering], createWeightsFor(covering, 1))).toBeLessThan(
      calculateTotalCost([strong], createWeightsFor(strong, 1)),
    );
  });

  it("gives a Pokémon that is best in two slots to the one that needs it more", async () => {
    const others: Finalist[] = [
      createFinalist(1, [[9], [1]]),
      createFinalist(2, [[8], [1]]),
      createFinalist(3, [[7], [1]]),
      createFinalist(4, [[1], [3]]),
      createFinalist(5, [[1], [2]]),
    ];

    expect(await chooseIds([createFinalist(6, [[10], [9]]), ...others], 2)).toEqual([
      [1, 2, 3],
      [6, 4, 5],
    ]);
  });

  it("puts only one of a group into a team, such as one mega", async () => {
    const megas: Finalist[] = [createFinalist(1, [[9]], "mega"), createFinalist(2, [[8]], "mega")];

    expect(await chooseIds([...megas, createFinalist(3, [[1]]), createFinalist(4, [[2]])], 1)).toEqual([[1, 4, 3]]);
  });

  it("fills every team when the groups allow it, also when the best ones would be in the way", async () => {
    const megas: Finalist[] = [1, 2].map((id: number) => createFinalist(id, [[1], [1]], "mega"));
    const others: Finalist[] = [3, 4, 5, 6].map((id: number) => createFinalist(id, [[50], [50]]));

    expect((await chooseIds([...others, ...megas], 2)).map((team: number[]) => team.length)).toEqual([3, 3]);
  });

  it("makes only full teams, because no other can leave", async () => {
    const four: Finalist[] = [1, 2, 3, 4].map((id: number) => createFinalist(id, [[id], [10 - id]]));
    const sizes: number[] = (await chooseIds(four, 2)).map((team: number[]) => team.length);

    expect(sizes.sort()).toEqual([0, 3]);
  });

  it("makes no team of fewer than three", async () => {
    expect(await chooseIds([createFinalist(1, [[1]]), createFinalist(2, [[2]])], 1)).toEqual([[]]);
    expect(await chooseIds([], 2)).toEqual([[], []]);
  });

  it("makes no more teams than there are expeditions left, and drops the worst slot", async () => {
    const six: Finalist[] = [1, 2, 3, 4, 5, 6].map((id: number) => createFinalist(id, [[1], [5]]));

    expect((await chooseIds(six, 2, 1)).map((team: number[]) => team.length)).toEqual([0, 3]);
    expect(await chooseIds(six, 2, 0)).toEqual([[], []]);
  });

  it("lets a team take a member of another one, which then gets a free one in its place", async () => {
    const finalists: Finalist[] = [
      createFinalist(1, [
        [7, 5],
        [4, 4],
      ]),
      createFinalist(2, [
        [6, 3],
        [3, 8],
      ]),
      createFinalist(3, [
        [1, 8],
        [2, 1],
      ]),
      createFinalist(4, [
        [1, 6],
        [7, 2],
      ]),
      createFinalist(5, [
        [4, 1],
        [2, 3],
      ]),
      createFinalist(6, [
        [2, 7],
        [8, 4],
      ]),
      createFinalist(7, [
        [5, 1],
        [2, 9],
      ]),
    ];

    expect(sortNumbers(await chooseIds(finalists, 2))).toEqual([
      [1, 2, 3],
      [4, 6, 7],
    ]);
    expect(await calculateCostOfChoice(finalists, 2)).toBeCloseTo(calculateLowestCost(finalists, 2));
  });

  it("lets every slot choose first once, because the first slot can take what another one needs more", async () => {
    const finalists: Finalist[] = [
      createFinalist(1, [
        [6, 9],
        [9, 6],
      ]),
      createFinalist(2, [
        [8, 2],
        [7, 5],
      ]),
      createFinalist(3, [
        [4, 3],
        [5, 1],
      ]),
      createFinalist(4, [
        [3, 7],
        [1, 8],
      ]),
      createFinalist(5, [
        [5, 7],
        [6, 2],
      ]),
      createFinalist(6, [
        [2, 8],
        [1, 3],
      ]),
      createFinalist(7, [
        [8, 1],
        [1, 7],
      ]),
    ];

    expect(sortNumbers(await chooseIds(finalists, 2))).toEqual([
      [5, 6, 7],
      [1, 2, 4],
    ]);
    expect(await calculateCostOfChoice(finalists, 2)).toBeCloseTo(calculateLowestCost(finalists, 2));
  });

  it("gives every plan once, the cheapest first", async () => {
    const finalists: Finalist[] = Array.from({ length: 9 }, (_: unknown, index: number) =>
      createFinalist(index + 1, [
        [1 + ((index * 5) % 7), 1 + ((index * 3) % 8)],
        [1 + ((index * 4) % 9), 1 + ((index * 7) % 5)],
        [1 + ((index * 2) % 7), 1 + ((index * 5) % 9)],
      ]),
    );
    const weights: Float64Array[] = createWeightsFor(finalists, 3);
    const plans: Plan[] = await findPlans(finalists, weights, 3, PATIENT);
    const costs: number[] = plans.map((plan: Plan) => calculateTotalCost(plan, weights));

    expect(plans.length).toBeGreaterThan(1);
    expect(new Set(costs.map((cost: number) => cost.toFixed(6))).size).toBe(plans.length);
    expect(costs).toEqual(costs.toSorted((one: number, other: number) => one - other));
  });

  it("comes close to the best there is, with as many full teams", async () => {
    const ratios: number[] = [];

    for (let round: number = 0; round < MADE_UP_ROUNDS; round++) {
      const finalists: Finalist[] = Array.from({ length: 8 }, (_: unknown, index: number) => {
        const id: number = 1 + ((index * 5 + round) % 7);
        const wins: number[][] = [0, 1].map((slot: number) =>
          Array.from(
            { length: 6 },
            (_: unknown, opponent: number) => 1 + ((index * 7919 + round * 31 + opponent * 389 + slot * 97) % 23),
          ),
        );

        return createFinalist(id, wins, id <= LAST_MEGA_ID ? "mega" : String(id));
      });

      expect((await chooseIds(finalists, 2)).map((team: number[]) => team.length)).toEqual([3, 3]);

      ratios.push(Math.exp((await calculateCostOfChoice(finalists, 2)) - calculateLowestCost(finalists, 2)));
    }

    expect(Math.max(...ratios)).toBeLessThan(1.05);
    expect(ratios.reduce((sum: number, ratio: number) => sum + ratio, 0) / ratios.length).toBeLessThan(1.005);
  });
});

describe("findMostFullTeams", () => {
  it("makes exactly as many as there can be, also with Pokémon that are kept apart", async () => {
    for (let round: number = 0; round < SCARCE_ROUNDS; round++) {
      const finalists: Finalist[] = createScarceRoster(round);
      const teams: Finalist[][] = await findMostFullTeams(finalists, 3, PATIENT);
      const allowed: boolean = teams.every((team: Finalist[]) => countFullTeams(team, 1, canBeTogether) > 0);

      expect({ round, count: teams.length }).toEqual({ round, count: countFullTeams(finalists, 3, canBeTogether) });
      expect(allowed).toBe(true);
      expect(new Set(teams.flat()).size).toBe(teams.length * 3);
    }
  });

  it("leads to as many teams in the choice, none of them forbidden", async () => {
    for (let round: number = 0; round < SCARCE_ROUNDS; round++) {
      const finalists: Finalist[] = createScarceRoster(round);
      const plans: Plan[] = await findPlans(finalists, createWeightsFor(finalists, 3), 3, PATIENT);
      const most: number = (await findMostFullTeams(finalists, 3, PATIENT)).length;

      for (const plan of plans) {
        const teams: Plan = plan.filter((team: readonly Finalist[]) => team.length > 0);

        expect(teams).toHaveLength(most);
        expect(teams.every((team: readonly Finalist[]) => findAllFullTeams(team, [[]]).length > 0)).toBe(true);
      }
    }
  });

  it("stops when nobody waits for the teams any more", async () => {
    const outdated: AbortController = new AbortController();
    outdated.abort();

    await expect(findMostFullTeams(createScarceRoster(511), 3, new Portions(outdated.signal))).rejects.toThrow();
  });

  it("doesn't try again what has failed", async () => {
    const kyurem: Finalist[] = Array.from({ length: 4 }, () => createFinalist(64601, [[1]], "kyurem"));
    const others: Finalist[] = [644, 644, 643, 1, 2, 3, 4, 5, 6].map((id: number) => createFinalist(id, [[1]]));
    const portions: Portions = new Portions(new AbortController().signal);
    // It asks for a pause once for every set of Pokémon that it tries to make teams of: about 1200 times, and 7200 when it
    // starts again on those that have failed.
    const tries: Mock<() => Promise<void>> = vi.spyOn(portions, "pauseWhenDue");

    expect(await findMostFullTeams([...kyurem, ...others], 4, portions)).toHaveLength(3);
    expect(tries.mock.calls.length).toBeLessThan(2000);
  });
});
