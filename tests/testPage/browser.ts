import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { extname, join, resolve } from "node:path";
import type { BrowserContext, Route } from "@playwright/test";
import { chromium } from "@playwright/test";

/** The address of the real game, because the extension runs nowhere else. */
export const TEST_PAGE_ADDRESS: string = "https://pokecatch-online.app/";

/** Without a folder Playwright makes an empty profile, and deletes it when the browser closes. */
const NEW_PROFILE: string = "";
const REPOSITORY: string = resolve(import.meta.dirname, "../..");
const EXTENSION: string = join(REPOSITORY, ".output/chrome-mv3");
/** What a page of the extension loads comes from the extension, as it does for a player. */
const EXTENSION_PROTOCOL: string = "chrome-extension:";
const START_PATH: string = "/";
const PAGE_FILE: string = "tests/testPage/index.html";
const SERVED_FOLDERS: readonly string[] = ["tests/testPage/", "src/game/"];
/** The game's own pictures are not in the repository. */
const PICTURE_FOLDERS: readonly string[] = ["assets/pokemon/", "assets/items/", "assets/ui/"];
const NO_PICTURE: string = '<svg xmlns="http://www.w3.org/2000/svg"/>';
/**
 * The game's own policy, as its page sent it on 2026-12-31, without the addresses and hashes that nothing here needs. What it forbids the game's
 * page, it has to forbid this one, or something of ours could work here and not in the game.
 */
const CONTENT_SECURITY_POLICY: string = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");
const CONTENT_TYPES: Readonly<Record<string, string>> = {
  ".css": "text/css",
  ".html": "text/html",
  ".json": "application/json",
  ".ts": "text/javascript",
};

/**
 * Starts Chromium with an empty profile and the built extension, exactly as it is shipped. The browser believes that it is on the game's
 * address, but every request is answered from the files of this repository, and no address on the internet can be found.
 */
export async function startTestBrowser(headless: boolean, extraArguments: string[] = []): Promise<BrowserContext> {
  const context: BrowserContext = await chromium.launchPersistentContext(NEW_PROFILE, {
    // Only the full Chromium loads extensions, not the smaller one that Playwright takes for running without a window.
    channel: "chromium",
    headless,
    viewport: headless ? { width: 1920, height: 1080 } : null,
    args: [
      `--disable-extensions-except=${EXTENSION}`,
      `--load-extension=${EXTENSION}`,
      "--host-resolver-rules=MAP * ~NOTFOUND",
      ...extraArguments,
    ],
  });

  await context.route("**/*", answerFromRepository);

  return context;
}

async function answerFromRepository(route: Route): Promise<void> {
  const { protocol, pathname }: URL = new URL(route.request().url());

  if (protocol === EXTENSION_PROTOCOL) {
    await route.continue();
    return;
  }

  const file: string = pathname === START_PATH ? PAGE_FILE : pathname.slice(1);
  const contentType: string | undefined = CONTENT_TYPES[extname(file)];

  if (PICTURE_FOLDERS.some((folder: string) => file.startsWith(folder))) {
    await route.fulfill({ contentType: "image/svg+xml", body: NO_PICTURE });
    return;
  }

  if (contentType === undefined || !SERVED_FOLDERS.some((folder: string) => file.startsWith(folder))) {
    await route.fulfill({ status: 404 });
    return;
  }

  const text: string = await readFile(join(REPOSITORY, file), "utf8");
  await route.fulfill({
    contentType,
    headers: { "content-security-policy": CONTENT_SECURITY_POLICY },
    body: file.endsWith(".ts") ? stripTypeScriptTypes(text) : text,
  });
}
