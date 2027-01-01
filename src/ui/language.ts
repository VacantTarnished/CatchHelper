import type { Language } from "../game/data/model/types/language";
import { toLanguage } from "../game/data/names";

/**
 * The language that the game is shown in. The game writes it into its page when it starts, and loads the page anew when
 * the player chooses another one. Ask only when something is drawn: before the game has started, it isn't there yet.
 */
export function getShownLanguage(): Language {
  return toLanguage(document.documentElement.lang);
}
