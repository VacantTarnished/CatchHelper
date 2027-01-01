import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import type { DataFiles } from "./model/interfaces/dataFiles.ts";

const NUMBERS_FILE: string = "gameData.json";
const NAMES_FILE: string = "names.json";

/** Where the extension imports the data files from. Git ignores the folder, so a new checkout doesn't have it. */
export const GENERATED_FOLDER: URL = new URL("../../../src/game/generated/", import.meta.url);

export async function saveDataFiles({ numbersJson, namesJson }: DataFiles, folder: URL): Promise<void> {
  await mkdir(folder, { recursive: true });
  await saveFile(new URL(NUMBERS_FILE, folder), numbersJson);
  await saveFile(new URL(NAMES_FILE, folder), namesJson);
}

async function saveFile(file: URL, text: string): Promise<void> {
  await writeFile(file, text);
  // The daily check prints its results for the workflow, so this goes to the other output.
  console.error(`Wrote ${file.pathname} (${Math.round(Buffer.byteLength(text) / 1024)} KB).`);
}

export function findMissingFiles(folder: URL): string[] {
  return [NUMBERS_FILE, NAMES_FILE].filter((name: string) => !existsSync(new URL(name, folder)));
}
