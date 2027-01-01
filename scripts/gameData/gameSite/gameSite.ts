import { HttpStatus } from "./model/enums/httpStatus.ts";
import type { GameScripts } from "./model/interfaces/gameScripts.ts";

const GAME_SITE: string = "https://pokecatch-online.app/";
/**
 * The address of a script of the game, written so narrowly that it can hold nothing but a path. Everything that asks where
 * the game's scripts are goes by it, so that the daily check can't miss one that the data is made from.
 */
const SCRIPT_ADDRESS: RegExp = /https:\/\/pokecatch-online\.app\/[\w./-]+\.js\b/g;
const BUNDLE_NAME: RegExp = /\/app\.[0-9a-f]+\.js$/;
/** A web page starts with a tag. Such an answer comes with status 200 too, for example while the game is being repaired. */
const SCRIPT_BEGINNING: RegExp = /^\s*[^\s<]/;
/** Long enough for the 4 MB of the bundle on a slow line. */
const LOADING_TIME_LIMIT_MILLISECONDS: number = 60_000;

/** The small script that starts the game. It names all others, each with a hash that changes with its content. */
export const BOOT_FILE_ADDRESS: string = `${GAME_SITE}boot.js`;

/** The game could not be found on its site. This says nothing about whether it has changed. */
export class LoadingError extends Error {}

export function findScripts(bootCode: string): GameScripts {
  const all: string[] = [...new Set(findScriptAddresses(bootCode))].sort();
  const bundle: string | undefined = all.find((address: string) => BUNDLE_NAME.test(address));

  if (bundle === undefined) {
    throw new LoadingError(`The start of the game names no app.<hash>.js, only ${all.length} other scripts.`);
  }

  return { bundle, all };
}

function findScriptAddresses(text: string): string[] {
  return [...text.matchAll(SCRIPT_ADDRESS)].map(([address]: RegExpExecArray) => address);
}

/** The addresses come from the game's own files. Nothing but the game's site is ever asked for one. */
export async function download(address: string): Promise<string> {
  if (findScriptAddresses(address)[0] !== address) {
    throw new Error(`${address} is not a script on the game's site.`);
  }

  try {
    return await loadScript(address);
  } catch (error) {
    throw new LoadingError(`${address} could not be loaded.`, { cause: error });
  }
}

async function loadScript(address: string): Promise<string> {
  const response: Response = await fetch(address, {
    redirect: "error",
    signal: AbortSignal.timeout(LOADING_TIME_LIMIT_MILLISECONDS),
  });

  if (response.status !== HttpStatus.Ok) {
    throw new Error(`The answer was ${response.status}.`);
  }

  const text: string = await response.text();

  if (!SCRIPT_BEGINNING.test(text)) {
    throw new Error("The answer was a web page or empty, and not a script.");
  }

  return text;
}
