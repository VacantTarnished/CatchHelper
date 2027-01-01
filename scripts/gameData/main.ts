import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { readCurrentData } from "./dataFile/currentData.ts";
import { GENERATED_FOLDER, saveDataFiles } from "./dataFile/generatedFiles.ts";
import { download, BOOT_FILE_ADDRESS } from "./gameSite/gameSite.ts";

// Makes the data files in src/game/generated/ from the game's public files:
//   npm run gamedata                 reads the current files from the game's site
//   npm run gamedata -- <folder>     reads files that were saved before, under the names they have on the site

const [folder]: string[] = process.argv.slice(2);

await saveDataFiles(await readCurrentData(await readGameFile(BOOT_FILE_ADDRESS), readGameFile), GENERATED_FOLDER);

async function readGameFile(address: string): Promise<string> {
  return folder === undefined ? download(address) : readFile(join(folder, basename(address)), "utf8");
}
