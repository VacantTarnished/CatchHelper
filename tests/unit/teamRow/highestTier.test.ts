import type { Mock } from "vitest";
import { describe, expect, it, vi } from "vitest";
import { createHighestTier } from "../../../src/teamRow/highestTier";
import type { BossFight } from "../../../src/teamRow/model/interfaces/bossFight";

describe("createHighestTier", () => {
  it("is the same fight in tier V for each of the lower ones", () => {
    const loadTaskOf: Mock<() => BossFight["loadTask"]> = vi.fn();

    expect(createHighestTier({ bossId: 150, tier: 4 }, loadTaskOf)?.tier).toBe(5);
    expect(loadTaskOf).toHaveBeenCalledExactlyOnceWith({ bossId: 150, tier: 5 });
  });

  it.each([5, undefined])("is nothing for a fight in tier %s", (tier: number | undefined) => {
    expect(createHighestTier({ tier }, vi.fn())).toBeUndefined();
  });
});
