import { findMissingFiles, GENERATED_FOLDER } from "./dataFile/generatedFiles.ts";

// Runs before every command that needs the data files, and stops it with an explanation when they are missing. It never
// loads them itself, so that nobody asks the game's site for them without meaning to.

const missing: string[] = findMissingFiles(GENERATED_FOLDER);

if (missing.length > 0) {
  console.error(`The game's data is missing: no ${missing.join(" and no ")} in ${GENERATED_FOLDER.pathname}
Git doesn't keep these files. Make them with:

  npm run gamedata

It loads about 7 MB from the game's site. From another checkout of the same version you can copy the folder instead.`);
  process.exitCode = 1;
}
