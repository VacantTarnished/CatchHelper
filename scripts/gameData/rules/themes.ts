import type { AnyNode } from "acorn";
import { toListOfFields, toText, toTexts } from "../gameCode/checkedConversions.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import type { Theme } from "./model/interfaces/theme.ts";

export function readThemes(game: AnyNode): Theme[] {
  const themes: GameValue = createSettingReader(game)("UNDERGROUND", "THEMES");

  return toListOfFields(themes, "the themes", "a theme").map(({ key, name, types }: Fields) => ({
    key: toText(key, "the key of a theme"),
    name: toText(name, "the name of a theme"),
    types: toTexts(types, "the types of a theme"),
  }));
}
