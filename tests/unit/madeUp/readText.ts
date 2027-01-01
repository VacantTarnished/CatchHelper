import type { Save } from "../../../src/game/save/model/interfaces/save";
import { readSave } from "../../../src/game/save/save";
import { PATIENT } from "./patientPortions";

/** Reads a save as the extension does, without any pauses. */
export function readText(text: string | null): Promise<Save | undefined> {
  return readSave(text, PATIENT);
}
