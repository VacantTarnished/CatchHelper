import type { MockInstance } from "vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WinEstimate } from "../../../src/estimates/model/interfaces/winEstimate";
import { createZoneFight } from "../../../src/fights/fightKinds";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../../../src/game/save/model/interfaces/fightSave";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { findImprovements } from "../../../src/improvements/improvements";
import { DEFAULT_SETTINGS } from "../../../src/settings/settings";
import { listSwitchAdvice } from "../../../src/switches/switchAdvice";
import { openBossFight } from "../../../src/teamRow/bossFight";
import { findRowContent } from "../../../src/teamRow/foundTeam";
import { LastRow } from "../../../src/teamRow/lastRow";
import type { ImprovementAdvice } from "../../../src/teamRow/model/interfaces/improvementAdvice";
import type { OpenFight } from "../../../src/teamRow/model/interfaces/openFight";
import type { ShownRow } from "../../../src/teamRow/model/interfaces/shownRow";
import { findBossTeam, findFastBossTeam } from "../../../src/teams/bossTeam";
import { takeVersionsFrom } from "../../../src/switches/versions";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { createSave } from "../madeUp/createSave";
import { createManyPokemon } from "../madeUp/manyPokemon";
import { createBossTask } from "../madeUp/bossTask";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { MAGIKARP, RAYQUAZA, SNORLAX } from "../madeUp/pokemonIds";
import { createStrongTeam } from "../madeUp/strongPokemon";
import { createSwitchedPokemon, createSwitchedTask } from "../madeUp/switchedFight";

const TEAM: readonly OwnedPokemon[] = createStrongTeam();
const ID: string = "made up";
const UNKNOWN_FIGHT: string = "Nobody knows the made-up fight.";
const FIGHT: OpenFight = openBossFight({
  id: ID,
  loadTask: ({ pokemon }: FightSave) => Promise.resolve(createTask(pokemon)),
  unknownFight: UNKNOWN_FIGHT,
});
const UNKNOWN: OpenFight = openBossFight({
  id: ID,
  loadTask: () => Promise.resolve(undefined),
  unknownFight: UNKNOWN_FIGHT,
});

/** The tasks here bring their Pokémon themselves. */
const EMPTY_SAVE: string = JSON.stringify({ mons: [], under: { slots: [] } });
const HIGHEST_TIER: number = 5;
const EASY_POWER: number = 0.4;
const HARD_POWER: number = 0.9;
const HOPELESS_POWER: number = 5;

let log: MockInstance<typeof console.warn>;

function createTask(pokemon: readonly OwnedPokemon[]): BossTask {
  return createBossTask({ boss: { id: MAGIKARP, level: 100 }, pokemon });
}

/** Against this boss a team that wins as often can be much faster. */
function createLongTask(pokemon: readonly OwnedPokemon[]): BossTask {
  return {
    ...createTask(pokemon),
    kind: createZoneFight({ hitPoints: 3, power: 0.6 }),
    boss: { id: SNORLAX, level: 100 },
  };
}

beforeEach(() => {
  log = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  log.mockRestore();
});

describe("openBossFight", () => {
  it("finds a team among the player's Pokémon, and says as soon as there will be one", async () => {
    const tellAboutSearch: () => void = vi.fn();
    const team: readonly OwnedPokemon[] = await FIGHT.findTeam(
      await createSave(TEAM),
      PATIENT,
      tellAboutSearch,
      DEFAULT_SETTINGS,
      PAGE_FIGHTS,
    );

    expect(team.length).toBeGreaterThanOrEqual(4);
    expect(TEAM).toEqual(expect.arrayContaining([...team]));
    expect(tellAboutSearch).toHaveBeenCalledOnce();
    expect(log).not.toHaveBeenCalled();
  });

  it.each([
    [true, true, true],
    [true, false, false],
    [undefined, true, false],
  ])(
    "takes the fastest team only where speed counts (%s) and the player wants it (%s)",
    async (speedCounts: boolean | undefined, fastestTeam: boolean, isFast: boolean) => {
      const save: Save = await createSave(createManyPokemon());
      const task: BossTask = createLongTask(save.pokemon);
      const fight: OpenFight = openBossFight({
        id: ID,
        loadTask: () => Promise.resolve(task),
        speedCounts,
        unknownFight: UNKNOWN_FIGHT,
      });
      const team: readonly OwnedPokemon[] = await fight.findTeam(
        save,
        PATIENT,
        () => undefined,
        {
          ...DEFAULT_SETTINGS,
          fastestTeam,
        },
        PAGE_FIGHTS,
      );
      const fast: OwnedPokemon[] = await findFastBossTeam(task, save.speed, PATIENT, PAGE_FIGHTS);
      const surest: OwnedPokemon[] = await findBossTeam(task, PATIENT, PAGE_FIGHTS);

      expect(fast).not.toEqual(surest);
      expect(team).toEqual(isFast ? fast : surest);
    },
  );

  it("estimates a team at the speed that the player has chosen in the game", async () => {
    const save: Save = await createSave(TEAM);
    const slow: WinEstimate = await estimate({ ...save, speed: 1 });
    const fast: WinEstimate = await estimate({ ...save, speed: 4 });

    expect(slow.chance).toBe(1);
    expect(fast.chance).toBe(1);
    expect(fast.seconds).toBeLessThan(slow.seconds ?? 0);
  });

  it("shows only the team as long as the strength of the boss isn't known", async () => {
    const save: Save = await createSave(TEAM);
    const isTeamOnly: (isStrengthKnown?: () => boolean) => boolean | undefined = (isStrengthKnown?: () => boolean) =>
      openBossFight({
        id: ID,
        loadTask: () => Promise.resolve(createTask(TEAM)),
        isStrengthKnown,
        unknownFight: UNKNOWN_FIGHT,
      }).showsTeamOnly?.(save);

    expect(isTeamOnly()).toBe(false);
    expect(isTeamOnly(() => true)).toBe(false);
    expect(isTeamOnly(() => false)).toBe(true);
  });

  it("recommends attacks to switch, but not against a boss whose strength isn't known", async () => {
    const pokemon: readonly OwnedPokemon[] = createSwitchedPokemon();
    const save: Save = await createSave(pokemon);
    const find: (isStrengthKnown: boolean) => Promise<readonly OwnedPokemon[]> = (isStrengthKnown: boolean) =>
      openBossFight({
        id: ID,
        loadTask: () => Promise.resolve(createSwitchedTask(pokemon)),
        isStrengthKnown: () => isStrengthKnown,
        unknownFight: UNKNOWN_FIGHT,
      }).findTeam(save, PATIENT, () => undefined, DEFAULT_SETTINGS, PAGE_FIGHTS);

    expect(listSwitchAdvice(await find(true), pokemon)).toHaveLength(1);
    expect(listSwitchAdvice(await find(false), pokemon)).toEqual([]);
  });

  it("names whom to improve for the team with its attacks switched as it says", async () => {
    const pokemon: readonly OwnedPokemon[] = createSwitchedPokemon();
    const save: Save = await createSave(pokemon);
    const fight: OpenFight = openBossFight({
      id: ID,
      loadTask: () => Promise.resolve(createSwitchedTask(pokemon)),
      unknownFight: UNKNOWN_FIGHT,
    });
    const team: readonly OwnedPokemon[] = await fight.findTeam(
      save,
      PATIENT,
      () => undefined,
      DEFAULT_SETTINGS,
      PAGE_FIGHTS,
    );
    const followed: OwnedPokemon[] = takeVersionsFrom(team, pokemon);

    expect((await fight.findImprovements?.(save, team, PATIENT, PAGE_FIGHTS))?.improvements).toEqual(
      await findImprovements(createSwitchedTask(followed), team, save.speed, PATIENT, PAGE_FIGHTS),
    );
  });

  it.each([
    ["no team is good there", HARD_POWER],
    ["nobody can win it at all", HOPELESS_POWER],
  ])("names whom to improve for the highest tier as long as %s", async (_: string, power: number) => {
    const save: Save = await createSave(createManyPokemon());
    const fight: OpenFight = openTierFight(save.pokemon, power);
    const team: readonly OwnedPokemon[] = await fight.findTeam(
      save,
      PATIENT,
      () => undefined,
      DEFAULT_SETTINGS,
      PAGE_FIGHTS,
    );
    const advice: ImprovementAdvice | undefined = await fight.findImprovements?.(save, team, PATIENT, PAGE_FIGHTS);

    expect(advice?.tier).toBe(HIGHEST_TIER);
    expect(advice?.improvements).not.toHaveLength(0);
  });

  it("still names them for the highest tier when the popup was closed before, and is open for the same fight again", async () => {
    const pokemon: readonly OwnedPokemon[] = createManyPokemon();
    const lastRow: LastRow = new LastRow();
    const first: ShownRow | undefined = await showRow(openTierFight(pokemon, HARD_POWER), lastRow, isEstimated);
    expect(first?.estimate).toBeDefined();
    expect(first?.advice).toBeUndefined();

    const second: ShownRow | undefined = await showRow(openTierFight(pokemon, HARD_POWER), lastRow);
    expect(second?.team).toEqual(first?.team);
    expect(second?.advice?.tier).toBe(HIGHEST_TIER);
    expect(second?.advice?.improvements).not.toHaveLength(0);
  });

  it("names them for the open tier when one team wins in all of them", async () => {
    const save: Save = await createSave(createManyPokemon());
    const fight: OpenFight = openTierFight(save.pokemon, EASY_POWER);
    const team: readonly OwnedPokemon[] = await fight.findTeam(
      save,
      PATIENT,
      () => undefined,
      DEFAULT_SETTINGS,
      PAGE_FIGHTS,
    );
    const advice: ImprovementAdvice | undefined = await fight.findImprovements?.(save, team, PATIENT, PAGE_FIGHTS);

    expect(advice?.tier).toBeUndefined();
    expect(advice?.improvements).not.toHaveLength(0);
  });

  it("has no team for a fight that the game's data doesn't know, says so once, and never estimates one", async () => {
    const save: Save = await createSave(TEAM);

    expect(await UNKNOWN.findTeam(save, PATIENT, () => undefined, DEFAULT_SETTINGS, PAGE_FIGHTS)).toEqual([]);
    expect(await UNKNOWN.findTeam(save, PATIENT, () => undefined, DEFAULT_SETTINGS, PAGE_FIGHTS)).toEqual([]);
    expect(log.mock.calls).toEqual([[`[CatchHelper] ${UNKNOWN_FIGHT}`]]);
    await expect(UNKNOWN.estimateTeam?.(save, TEAM, PATIENT, PAGE_FIGHTS)).rejects.toThrow(UNKNOWN_FIGHT);
  });
});

/** A fight in a low tier of a boss that is as strong as this in its highest one. */
function openTierFight(pokemon: readonly OwnedPokemon[], highestPower: number): OpenFight {
  return openBossFight({
    id: ID,
    loadTask: () => Promise.resolve(createTierTask(pokemon, 0.8)),
    highestTier: {
      tier: HIGHEST_TIER,
      loadTask: () => Promise.resolve(createTierTask(pokemon, highestPower)),
    },
    unknownFight: UNKNOWN_FIGHT,
  });
}

function createTierTask(pokemon: readonly OwnedPokemon[], power: number): BossTask {
  return {
    ...createLongTask(pokemon),
    kind: createZoneFight({ hitPoints: 6, power }),
    boss: { id: RAYQUAZA, level: 100 },
  };
}

/** The last that the row shows for the fight, until all is worked out or the player closes the popup. */
async function showRow(
  fight: OpenFight,
  lastRow: LastRow,
  closes: (row: ShownRow) => boolean = () => false,
): Promise<ShownRow | undefined> {
  const closing: AbortController = new AbortController();
  let last: ShownRow | undefined = undefined;

  try {
    await findRowContent(
      { fight, saveText: EMPTY_SAVE, settings: DEFAULT_SETTINGS },
      lastRow,
      closing.signal,
      (row: ShownRow | undefined) => {
        last = row;

        if (row !== undefined && closes(row)) {
          closing.abort();
        }
      },
    );
  } catch (error) {
    if (!closing.signal.aborted) {
      throw error;
    }
  }

  return last;
}

function isEstimated({ estimate: known }: ShownRow): boolean {
  return known !== undefined;
}

async function estimate(save: Save): Promise<WinEstimate> {
  return (await FIGHT.estimateTeam?.(save, TEAM, PATIENT, PAGE_FIGHTS)) as WinEstimate;
}
