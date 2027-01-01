import type { Save } from "../../../src/game/save/model/interfaces/save";
import { readText } from "./readText";

/** For tests of what is made of a save that can be read. */
export async function readMadeUpSave(text: string): Promise<Save> {
  const save: Save | undefined = await readText(text);

  if (save === undefined) {
    throw new Error("The made-up save can't be read.");
  }

  return save;
}
