import { describe, expect, it } from "vitest";
import type { Settings } from "../../../src/settings/model/interfaces/settings";
import { DEFAULT_SETTINGS, toSettings } from "../../../src/settings/settings";

const CHOSEN: Settings = { fastestTeam: false, highestLootLossPercent: 10 };

describe("toSettings", () => {
  it("starts with the fastest team and 5 % of the loot", () => {
    expect(toSettings({})).toEqual({ fastestTeam: true, highestLootLossPercent: 5 });
  });

  it("takes what the player has chosen", () => {
    expect(toSettings({ ...CHOSEN })).toEqual(CHOSEN);

    for (const highestLootLossPercent of [0, 7, 100]) {
      expect(toSettings({ highestLootLossPercent })).toEqual({ ...DEFAULT_SETTINGS, highestLootLossPercent });
    }
  });

  it.each([null, "7", "true", -1, 101, 2.5, Number.NaN, Infinity, {}, []])(
    "doesn't take %j for a choice",
    (odd: unknown) => {
      expect(toSettings({ fastestTeam: odd, highestLootLossPercent: odd })).toEqual(DEFAULT_SETTINGS);
    },
  );

  it("keeps the others when one isn't understood", () => {
    expect(toSettings({ ...CHOSEN, highestLootLossPercent: "10" })).toEqual({ ...CHOSEN, highestLootLossPercent: 5 });
  });
});
