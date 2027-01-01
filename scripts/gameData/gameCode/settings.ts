import type { AnyNode } from "acorn";
import { findAssignedValue, findProperty } from "./codeSearch.ts";
import type { SettingReader } from "./model/types/settingReader.ts";
import { readValue } from "./valueReader.ts";

export function createSettingReader(game: AnyNode): SettingReader {
  const settings: AnyNode = findAssignedValue(game, "CONFIG");

  return (...path: string[]) => readValue(findProperty(settings, ...path));
}
