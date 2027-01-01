import { findScripts } from "../gameSite/gameSite.ts";
import type { GameScripts } from "../gameSite/model/interfaces/gameScripts.ts";
import { readLanguageFiles, readLanguage } from "../languages/languages.ts";
import type { Language } from "../languages/model/interfaces/language.ts";
import { createDataFiles } from "./dataFile.ts";
import type { DataFiles } from "./model/interfaces/dataFiles.ts";
import type { LoadText } from "./model/types/loadText.ts";

/** Makes the data files from the version of the game that its start names. `load` gets the text behind an address. */
export async function readCurrentData(bootCode: string, load: LoadText): Promise<DataFiles> {
  const { bundle, all }: GameScripts = findScripts(bootCode);
  const languageFiles: [string, string[]][] = [...readLanguageFiles(bootCode)];
  const missed: string[] = languageFiles
    .flatMap(([, addresses]: [string, string[]]) => addresses)
    .filter((address: string) => !all.includes(address));

  // The daily check knows a version of the game by these scripts, and would not notice a change of any other.
  if (missed.length > 0) {
    throw new Error(`These language files are not among the scripts that were found: ${missed.join(", ")}.`);
  }

  const [gameSourceCode, languages]: [string, Language[]] = await Promise.all([
    load(bundle),
    Promise.all(languageFiles.map(([key, addresses]: [string, string[]]) => loadLanguage(key, addresses, load))),
  ]);

  return createDataFiles(gameSourceCode, languages);
}

async function loadLanguage(key: string, addresses: readonly string[], load: LoadText): Promise<Language> {
  return readLanguage(key, await Promise.all(addresses.map(load)));
}
