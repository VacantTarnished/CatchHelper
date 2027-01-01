import type { ConfigEnv } from "wxt";
import { defineConfig } from "wxt";
import { GAME_ORIGIN, GAME_PAGES } from "./src/game/gameOrigin";

/** For keeping the settings in the extension itself. The browsers don't ask the player about it. */
const PERMISSIONS: string[] = ["storage"];

/**
 * The page of the hidden frame with the workers. Chrome lets only the game's page show it, and gives it an address that changes, so that the game can't
 * look for the extension by it. The older kind of manifest for Firefox has no `matches`, so every site could show it there. Only the address, which is
 * different in every browser and told to nobody, and the check in the frame (`startWorkers.ts`) protect it.
 */
const WORKER_PAGE: { resources: string[]; matches: string[] } = {
  resources: ["threads.html"],
  matches: [GAME_PAGES],
};

export default defineConfig({
  srcDir: "src",
  // Every import is written out, so that a reader sees where a name comes from.
  imports: false,
  // With a name of its own for every part of a data file, Vite would write the file as code.
  // As one text for JSON.parse browsers read it much faster.
  vite: () => ({ json: { namedExports: false } }),
  manifest: ({ browser }: ConfigEnv) => {
    if (browser !== "firefox") {
      // The first one with subgrid, which lines up the columns of a team.
      return {
        name: "CatchHelper",
        permissions: PERMISSIONS,
        minimum_chrome_version: "117",
        web_accessible_resources: [{ ...WORKER_PAGE, use_dynamic_url: true }],
      };
    }

    return {
      name: "CatchHelper",
      permissions: PERMISSIONS,
      web_accessible_resources: [WORKER_PAGE],
      browser_specific_settings: {
        gecko: {
          // Firefox recognizes the add-on by this id, so it never changes once somebody has installed it.
          id: "catchhelper@vacanttarnished",
          // Vite builds for 114 and later. 115 is an extended support release, the one for computers with an old system.
          strict_min_version: "115.0",
          // Firefox asks every new add-on to state which data it collects.
          data_collection_permissions: { required: ["none"] },
        },
      },
    };
  },
  webExt: {
    startUrls: [GAME_ORIGIN],
  },
});
