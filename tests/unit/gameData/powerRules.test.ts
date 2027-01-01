import { describe, expect, it } from "vitest";
import { readPowerRules } from "../../../scripts/gameData/attacks/powerRules";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import type { PowerRule } from "../../../src/game/data/model/interfaces/powerRule";

function readRules(byCondition: string, byHealth: string = ""): Record<string, PowerRule> {
  return readPowerRules(parseScript(`t.CONFIG={POWER_IF:{${byCondition}},POWER_HP:{${byHealth}}}`));
}

describe("readPowerRules", () => {
  it("reads which conditions double the power of a move", () => {
    expect(
      readRules(
        "venoshock:{foe:['poison']},facade:{self:['burn'],fullAtk:!0},wake:{foe:['sleep'],cure:!0},brine:{half:!0}",
      ),
    ).toEqual({
      venoshock: { kind: "targetCondition", conditions: ["poison"] },
      facade: { kind: "ownCondition", conditions: ["burn"] },
      wake: { kind: "targetCondition", conditions: ["sleep"], endsCondition: true },
      brine: { kind: "halfOfTarget" },
    });
  });

  it("reads whose HP the power of a move goes by", () => {
    expect(readRules("", "eruption:{user:!0},'crush-grip':{foe:!0},flail:{low:[[1,200],[48,20]]}")).toEqual({
      eruption: { kind: "ownHealth" },
      "crush-grip": { kind: "targetHealth" },
      flail: {
        kind: "ownHealthSteps",
        steps: [
          [1, 200],
          [48, 20],
        ],
      },
    });
  });

  it.each([
    ["hex:{foe:['poison'],times:3}", ""],
    ["facade:{self:['burn']}", ""],
    ["brine:{half:!0,cure:!0}", ""],
    ["", "eruption:{user:!0,foe:!0}"],
    ["", "eruption:{share:.5}"],
  ])("stops at a rule that the extension doesn't know: %s%s", (byCondition: string, byHealth: string) => {
    expect(() => readRules(byCondition, byHealth)).toThrow("goes by something that the extension doesn't know");
  });
});
