import type { ContentScriptContext } from "wxt/utils/content-script-context";
import { defineContentScript } from "wxt/utils/define-content-script";
import { findCandyFight } from "../candyFactory/candyFight";
import { findLeagueFight } from "../eliteLeague/leagueFight";
import { GAME_PAGES } from "../game/gameOrigin";
import { findZoneFight } from "../legendaryZones/zoneFight";
import { LevelingTips } from "../leveling/leveling";
import { findChapterRaidFight } from "../megaRaids/chapterRaidFight";
import { findLegendaryRaidFight } from "../megaRaids/legendaryRaidFight";
import { pause } from "../pacing/portions";
import { findPokeblockBossFight } from "../pokeblockBoss/pokeblockBossFight";
import { SettingsEntry } from "../settings/settingsEntry";
import { SettingsStore } from "../settings/settingsStore";
import { findShinyRaidFight } from "../shinyRaids/shinyRaidFight";
import type { FindFight } from "../teamRow/model/types/findFight";
import { TeamRows } from "../teamRow/teamRows";
import { removeLeftoverPanels } from "../ui/leftoverPanels";
import { UndergroundRecommendations } from "../underground/underground";
import { findWorldBossFight } from "../worldBoss/worldBossFight";

/**
 * Every kind of fight that gets a recommended team below the places of the team. The first one that knows the fight counts, so
 * a special case stands before the general one.
 */
const FIGHT_FINDERS: readonly FindFight[] = [
  findWorldBossFight,
  findZoneFight,
  findChapterRaidFight,
  findLegendaryRaidFight,
  findPokeblockBossFight,
  findShinyRaidFight,
  findCandyFight,
  findLeagueFight,
];

/** Runs inside the page of the game. */
export default defineContentScript({
  matches: [GAME_PAGES],
  // WXT tells an older copy of this script to stop with an event of its own.
  // The message it sends as well would also reach the game's scripts.
  noScriptStartedPostMessage: true,
  async main(context: ContentScriptContext) {
    // The browser has just read the whole script, with the game's data in it. That alone takes a slow computer half a frame.
    await pause();

    // The extension can be reloaded or removed during the pause, and would not be told afterward.
    if (context.isValid) {
      const settings: SettingsStore = new SettingsStore();
      removeLeftoverPanels();
      new LevelingTips(context).start();
      new UndergroundRecommendations(context, settings).start();
      new TeamRows(context, FIGHT_FINDERS, settings).start();
      new SettingsEntry(context, settings).start();
    }
  },
});
