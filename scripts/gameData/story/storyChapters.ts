import type { AnyNode, Expression, ObjectExpression, SpreadElement } from "acorn";
import { RegionId } from "../../../src/game/data/model/enums/regionId.ts";
import { toListOfFields, toText } from "../gameCode/checkedConversions.ts";
import { findAssignedValue, findProperty, hasProperty } from "../gameCode/codeSearch.ts";
import { NodeType } from "../gameCode/model/enums/nodeType.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import { pickProperties } from "../gameCode/pickedProperties.ts";
import { readValue } from "../gameCode/valueReader.ts";

/** The code of every chapter of the game's story, in their order. */
export function findChapters(game: AnyNode): ObjectExpression[] {
  const chapters: AnyNode = findProperty(findAssignedValue(game, "STORY"), "CHAPTERS");

  if (chapters.type !== NodeType.ArrayExpression) {
    throw new Error(`Expected the chapters of the story to be a list, found ${chapters.type}.`);
  }

  return chapters.elements.map(toChapter);
}

/** The save names a chapter by its place, so none may be left out. */
function toChapter(chapter: Expression | SpreadElement | null): ObjectExpression {
  if (chapter?.type !== NodeType.ObjectExpression) {
    throw new Error("A chapter of the story is not understood.");
  }

  return chapter;
}

/** In the game's story the chapters of the first region name none. */
export function readRegionOfChapter(chapter: ObjectExpression): string {
  return hasProperty(chapter, "reg")
    ? toText(readValue(findProperty(chapter, "reg")), "the region of a chapter")
    : RegionId.Kanto;
}

/** Only these properties of its steps. Much of the rest is worked out by code. */
export function readStepsOfChapter(chapter: ObjectExpression, usedProperties: readonly string[]): Fields[] {
  return toListOfFields(
    readValue(pickProperties(findProperty(chapter, "steps"), usedProperties)),
    "the steps of a chapter",
    "a step",
  );
}
