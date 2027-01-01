import type { Mock } from "vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getSlotOfPopup } from "../../../src/game/screens/undergroundScreen";

const MARK_OF_UNDERGROUND: string = ".ug-leg";
const TITLE: string = "h2";

/** As much of the popup's head as is looked at, because these tests have no page. */
function createHead(elements: Record<string, string>): Element {
  const find: (selector: string) => Partial<Element> | null = (selector: string) =>
    selector in elements ? { textContent: elements[selector] } : null;

  return { querySelector: find } as Element;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the slot that the popup is open for", () => {
  // As the game writes them, looked up in its language files.
  it.each([
    "Équipe 3 · Souterrain",
    "Team 3 · Underground",
    "Equipo 3 · Subsuelo",
    "Team 3 · Untergrund",
    "队伍3 · 地下通道",
    "隊伍3 · 地下通道",
    "팀 3 · 지하통로",
    "チーム3 · 地下通路",
  ])("is the number in %s, counted from 0", (title: string) => {
    expect(getSlotOfPopup(createHead({ [MARK_OF_UNDERGROUND]: "", [TITLE]: title }))).toBe(2);
  });

  it("is none for another fight, whatever number that has", () => {
    expect(getSlotOfPopup(createHead({ [TITLE]: "Team 3 · Battle Tower" }))).toBeUndefined();
  });

  it("is missing when there is no number or no title any more, which is logged once", () => {
    const log: Mock<typeof console.warn> = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    expect(getSlotOfPopup(createHead({ [MARK_OF_UNDERGROUND]: "", [TITLE]: "Underground" }))).toBeUndefined();
    expect(getSlotOfPopup(createHead({ [MARK_OF_UNDERGROUND]: "" }))).toBeUndefined();
    expect(log).toHaveBeenCalledTimes(1);
  });
});
