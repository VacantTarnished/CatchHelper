import type { MockInstance } from "vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OpenCard } from "../../../src/game/screens/model/interfaces/openCard";
import { getXpToNextLevel } from "../../../src/leveling/logic/levelCosts";
import { LevelingAdvisor } from "../../../src/leveling/levelingAdvisor";
import type { LevelingAdvice } from "../../../src/leveling/model/interfaces/levelingAdvice";
import { PIKACHU, RAICHU } from "../madeUp/pokemonIds";

const AFTER_KANTO: object = { unlocked: 13, badges: ["Maître"] };
/** The advisor only compares it. */
const ELEMENT: Element = {} as Element;
/** The card stays open. */
const OPEN: AbortSignal = new AbortController().signal;

function createText(mons: readonly object[], changes: object = {}): string {
  return JSON.stringify({ mons, under: { slots: [] }, adv: AFTER_KANTO, items: { "exp-candy-big": 99 }, ...changes });
}

function createCard(changes: Partial<OpenCard> = {}): OpenCard {
  return {
    element: ELEMENT,
    candies: ELEMENT,
    speciesId: PIKACHU,
    shiny: false,
    level: 62,
    xp: { gained: 0, ofLevel: getXpToNextLevel(62, 0, "kanto") },
    canRankUp: false,
    ...changes,
  };
}

function advise(mons: readonly object[], card: OpenCard, changes: object = {}): Promise<LevelingAdvice | undefined> {
  return new LevelingAdvisor().advise(card, createText(mons, changes), OPEN);
}

let log: MockInstance<typeof console.warn>;

beforeEach(() => {
  log = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  log.mockRestore();
});

describe("LevelingAdvisor", () => {
  it("advises for the Pokémon whose card is open, and not for others", async () => {
    const mons: object[] = [
      { uid: "a", id: PIKACHU, level: 61 },
      { uid: "b", id: PIKACHU, level: 62, shiny: true },
      { uid: "c", id: PIKACHU, level: 62, xp: 0 },
      { uid: "d", id: RAICHU, level: 62 },
    ];

    expect((await advise(mons, createCard()))?.plan?.steps[0]).toMatchObject({ from: 62, to: 100 });
    expect(await advise(mons.slice(0, 2), createCard())).toBeUndefined();
  });

  it("tells equal ones apart by their rank and their XP", async () => {
    const mons: object[] = [
      { uid: "a", id: PIKACHU, level: 98, rank: 1 },
      { uid: "b", id: PIKACHU, level: 98, xp: 3_000_000 },
      { uid: "c", id: PIKACHU, level: 98, xp: 5 },
    ];
    const ofLevel: number = getXpToNextLevel(98, 0, "kanto");
    const adviceForB: LevelingAdvice | undefined = await advise(
      mons,
      createCard({ level: 98, xp: { gained: 3_000_000, ofLevel } }),
    );
    const adviceForC: LevelingAdvice | undefined = await advise(
      mons,
      createCard({ level: 98, xp: { gained: 5, ofLevel } }),
    );

    expect(adviceForB?.plan?.steps[0]?.candies[0]?.count).toBe(7);
    expect(adviceForC?.plan?.steps[0]?.candies[0]?.count).toBe(12);
  });

  it("says nothing when several could be meant that differ, but does when all get the same advice", async () => {
    const fighting: OpenCard = createCard({
      level: 98,
      xp: { gained: 7, ofLevel: getXpToNextLevel(98, 0, "kanto") },
    });
    const one: object = { uid: "a", id: PIKACHU, level: 98, xp: 1 };

    expect(await advise([one, { ...one, uid: "b" }], fighting)).toBeDefined();
    expect(await advise([one, { ...one, uid: "b", xp: 3_000_000 }], fighting)).toBeUndefined();
  });

  it("follows the Pokémon while the card still shows an earlier level", async () => {
    const advisor: LevelingAdvisor = new LevelingAdvisor();
    const twins: object[] = [
      { uid: "a", id: PIKACHU, level: 62 },
      { uid: "b", id: PIKACHU, level: 62 },
    ];
    await advisor.advise(createCard(), createText(twins), OPEN);
    const afterCandy: string = createText([twins[0] ?? {}, { uid: "b", id: PIKACHU, level: 64, xp: 9 }]);
    const card: OpenCard = createCard({ xp: { gained: 9, ofLevel: getXpToNextLevel(64, 0, "kanto") } });

    expect((await advisor.advise(card, afterCandy, OPEN))?.plan?.steps[0]?.from).toBe(64);
  });

  it.each<[string, object, Partial<OpenCard>]>([
    ["another species", { id: RAICHU }, { speciesId: RAICHU }],
    ["a shiny one", { shiny: true }, { shiny: true }],
    ["a lower level", { level: 50 }, { level: 50, xp: { gained: 0, ofLevel: getXpToNextLevel(50, 0, "kanto") } }],
  ])("looks for the Pokémon anew when the same card shows %s", async (_: string, other: object, shown: object) => {
    const advisor: LevelingAdvisor = new LevelingAdvisor();
    const first: object = { uid: "a", id: PIKACHU, level: 62 };
    const text: string = createText([first, { ...first, uid: "b", rank: 0, ...other }]);
    const fresh: LevelingAdvice | undefined = await new LevelingAdvisor().advise(createCard(shown), text, OPEN);
    await advisor.advise(createCard(), text, OPEN);

    expect(fresh).toBeDefined();
    expect(await advisor.advise(createCard(shown), text, OPEN)).toEqual(fresh);
  });

  it("says nothing when the game takes other XP for the level than we calculate", async () => {
    expect(
      await advise([{ uid: "a", id: PIKACHU, level: 62 }], createCard({ xp: { gained: 0, ofLevel: 5 } })),
    ).toBeUndefined();
    expect(log).toHaveBeenCalledWith(expect.stringContaining("other XP"));
  });

  it("warns before a rank only when it can still evolve and has no rank yet", async () => {
    const atTheTop: OpenCard = createCard({ level: 100, xp: undefined, canRankUp: true });
    const pikachu: object = { uid: "a", id: PIKACHU, level: 100 };

    expect(await advise([pikachu], atTheTop)).toMatchObject({ plan: undefined, losesEvolution: true });
    expect(await advise([pikachu], { ...atTheTop, canRankUp: false })).toBeUndefined();
    expect(await advise([{ ...pikachu, rank: 1 }], atTheTop)).toBeUndefined();
    expect(await advise([{ ...pikachu, id: RAICHU }], { ...atTheTop, speciesId: RAICHU })).toBeUndefined();
  });

  it("tells equal ones at the highest level apart by the rank on the card", async () => {
    const atTheTop: OpenCard = createCard({ level: 100, xp: undefined, canRankUp: true });
    const pikachu: object = { uid: "a", id: PIKACHU, level: 100 };
    const twins: object[] = [pikachu, { ...pikachu, uid: "b", rank: 1 }];

    expect(await advise(twins, { ...atTheTop, rank: 0 })).toMatchObject({ losesEvolution: true });
    expect(await advise(twins, { ...atTheTop, rank: 1 })).toBeUndefined();
    // The game could change how its card names the rank.
    expect(await advise(twins, { ...atTheTop, rank: undefined })).toBeUndefined();
  });

  it("says that the save can't be read, also after it could be", async () => {
    const advisor: LevelingAdvisor = new LevelingAdvisor();
    const mons: object[] = [{ uid: "a", id: PIKACHU, level: 62 }];

    expect(await advisor.advise(createCard(), createText(mons), OPEN)).toMatchObject({ readable: true });
    expect(await advisor.advise(createCard(), null, OPEN)).toEqual({ readable: false, losesEvolution: false });
    expect(await advisor.advise(createCard(), "{", OPEN)).toEqual({ readable: false, losesEvolution: false });
    expect(await advisor.advise(createCard(), createText(mons), OPEN)).toMatchObject({ readable: true });
  });

  it("ends reading the save when the card is closed", async () => {
    const closing: AbortController = new AbortController();
    const mons: object[] = [{ uid: "a", id: PIKACHU, level: 62 }];
    const advice: Promise<LevelingAdvice | undefined> = new LevelingAdvisor().advise(
      createCard(),
      createText(mons),
      closing.signal,
    );
    closing.abort();

    await expect(advice).rejects.toThrow();
  });

  it("says nothing when the save doesn't say how far the player is", async () => {
    const mons: object[] = [{ uid: "a", id: PIKACHU, level: 62 }];

    expect(await advise(mons, createCard(), { adv: { unlocked: "far" } })).toBeUndefined();
    expect(await advise(mons, createCard(), { link: { from: "kanto" } })).toBeUndefined();
  });

  it("says nothing instead of asking to buy everything when the bag has another shape, and logs it once", async () => {
    const mons: object[] = [{ uid: "a", id: PIKACHU, level: 62 }];

    expect(await advise(mons, createCard(), { items: ["exp-candy-big"] })).toBeUndefined();
    expect(await advise(mons, createCard(), { items: undefined })).toBeUndefined();
    expect(log).toHaveBeenCalledOnce();
  });

  it("still warns before a rank that costs an evolution when the bag has another shape", async () => {
    const mons: object[] = [{ uid: "a", id: PIKACHU, level: 62 }];

    expect(await advise(mons, createCard({ canRankUp: true }), { items: "full" })).toMatchObject({
      plan: undefined,
      losesEvolution: true,
    });
  });

  it("says nothing for a Pokémon that can't use the bag of the side that the player is on", async () => {
    const link: object = { from: "kanto", to: "johto", side: "to" };
    const travel: object = { to: ["johto"] };
    const adv: object = { unlocked: 20, badges: ["Maître"] };
    const xp: OpenCard["xp"] = { gained: 0, ofLevel: getXpToNextLevel(50, 0, "johto") };
    const mon: object = { uid: "a", id: PIKACHU, level: 50 };
    const card: OpenCard = createCard({ level: 50, xp });

    expect(await advise([{ ...mon, reg: "kanto" }], card, { link, travel, adv })).toBeUndefined();
    expect((await advise([{ ...mon, reg: "johto" }], card, { link, travel, adv }))?.plan?.target).toBe(62);
  });
});
