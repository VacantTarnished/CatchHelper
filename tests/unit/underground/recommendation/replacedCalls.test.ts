import type { Mock } from "vitest";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Save } from "../../../../src/game/save/model/interfaces/save";
import type * as saveModule from "../../../../src/game/save/save";
import type { Portions } from "../../../../src/pacing/portions";
import type { UndergroundAdvice } from "../../../../src/underground/logic/recommendation/model/types/undergroundAdvice";
import { UndergroundAdvisor } from "../../../../src/underground/logic/recommendation/recommendation";
import { createSaveText } from "../../../testPage/saves/madeUpSaves";
import { SaveKind } from "../../../testPage/saves/model/enums/saveKind";
import { NOW, TODAY } from "../../madeUp/days";
import { LOOT_LOSS } from "./lootLoss";

const OLDER: string | null = createSaveText(SaveKind.Few, 1, NOW);
const NEWER: string | null = createSaveText(SaveKind.None, 1, NOW);

const startReadingOlder: Mock<() => void> = vi.fn();
let finishReadingOlder: () => void = () => undefined;
const olderMayFinish: Promise<void> = new Promise<void>((resolve: () => void) => {
  finishReadingOlder = resolve;
});

// Reading the older save takes until the test lets it go on, so that a newer call overtakes it.
vi.mock("../../../../src/game/save/save", async (importOriginal: () => Promise<typeof saveModule>) => {
  const original: typeof saveModule = await importOriginal();

  return {
    ...original,
    readSave: async (text: string | null, portions: Portions): Promise<Save | undefined> => {
      if (text === OLDER) {
        startReadingOlder();
        await olderMayFinish;
      }

      return original.readSave(text, portions);
    },
  };
});

beforeEach(() => {
  // No portion is ever used up, so that no pause notices the newer call.
  vi.spyOn(performance, "now").mockReturnValue(1);
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("a call that was replaced while it read the save changes nothing any more", async () => {
  const advisor: UndergroundAdvisor = new UndergroundAdvisor(() => undefined);
  const replaced: Promise<UndergroundAdvice | undefined> = advisor.getAdvice(OLDER, TODAY, LOOT_LOSS);
  await vi.waitFor(() => {
    expect(startReadingOlder).toHaveBeenCalled();
  });
  const newer: UndergroundAdvice | undefined = await advisor.getAdvice(NEWER, TODAY, LOOT_LOSS);
  expect(newer).toEqual({ readable: true, recommended: [], slotsWithoutTeam: [0], away: [] });

  finishReadingOlder();

  expect(await replaced).toBeUndefined();
  expect(await advisor.getAdvice(NEWER, TODAY, LOOT_LOSS)).toBe(newer);
});
