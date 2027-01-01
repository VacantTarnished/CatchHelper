import type { AnyNode } from "acorn";
import type { Condition } from "../../../src/game/data/model/enums/condition.ts";
import { PowerRuleKind } from "../../../src/game/data/model/enums/powerRuleKind.ts";
import type { PowerRule } from "../../../src/game/data/model/interfaces/powerRule.ts";
import { toFields, toList, toNumbers, toTexts } from "../gameCode/checkedConversions.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import type { SettingReader } from "../gameCode/model/types/settingReader.ts";
import { createSettingReader } from "../gameCode/settings.ts";

const NUMBERS_OF_STEP: number = 2;

/** The moves whose power depends on conditions or HP, by the game's names for them. */
export function readPowerRules(game: AnyNode): Record<string, PowerRule> {
  const readSetting: SettingReader = createSettingReader(game);
  const byCondition: Fields = toFields(readSetting("POWER_IF"), "the moves that a condition makes stronger");
  const byHealth: Fields = toFields(readSetting("POWER_HP"), "the moves whose power goes by HP");

  return { ...convert(byCondition, toRuleByCondition), ...convert(byHealth, toRuleByHealth) };
}

function convert(rules: Fields, toRule: (fields: Fields) => PowerRule | undefined): Record<string, PowerRule> {
  return Object.fromEntries(
    Object.entries(rules).map(([move, value]: [string, GameValue]) => {
      const rule: PowerRule | undefined = toRule(toFields(value, `the power of ${move}`));

      if (rule === undefined) {
        throw new Error(
          `The power of "${move}" goes by something that the extension doesn't know: ${JSON.stringify(value)}.`,
        );
      }

      return [move, rule];
    }),
  );
}

function toRuleByCondition({ foe, self, half, cure, fullAtk, ...others }: Fields): PowerRule | undefined {
  if (Object.keys(others).length > 0) {
    return undefined;
  }

  if (foe !== undefined && self === undefined && half === undefined && fullAtk === undefined) {
    return {
      kind: PowerRuleKind.TargetCondition,
      conditions: toConditions(foe),
      endsCondition: cure === true || undefined,
    };
  }

  if (self !== undefined && foe === undefined && half === undefined && cure === undefined && fullAtk === true) {
    return { kind: PowerRuleKind.OwnCondition, conditions: toConditions(self) };
  }

  const onlyHalf: boolean = foe === undefined && self === undefined && cure === undefined && fullAtk === undefined;

  return half === true && onlyHalf ? { kind: PowerRuleKind.HalfOfTarget } : undefined;
}

/** The script that reads the effects of the moves makes sure that the game has no other conditions than the extension. */
function toConditions(value: GameValue): Condition[] {
  return toTexts(value, "the conditions that make a move stronger") as Condition[];
}

function toRuleByHealth({ user, foe, low, ...others }: Fields): PowerRule | undefined {
  const known: GameValue[] = [user, foe, low].filter((value: GameValue) => value !== undefined);

  if (Object.keys(others).length > 0 || known.length !== 1) {
    return undefined;
  }

  if (low !== undefined) {
    return { kind: PowerRuleKind.OwnHealthSteps, steps: toList(low, "the steps of a power").map(toStep) };
  }

  return { kind: user === true ? PowerRuleKind.OwnHealth : PowerRuleKind.TargetHealth };
}

function toStep(value: GameValue): number[] {
  const step: number[] = toNumbers(value, "a step of a power");

  if (step.length !== NUMBERS_OF_STEP) {
    throw new Error("A step of a power has more or less than two numbers.");
  }

  return step;
}
