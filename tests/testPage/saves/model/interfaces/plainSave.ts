import type { SavedAdventure } from "./savedAdventure.ts";
import type { SavedDexEntry } from "./savedDexEntry.ts";
import type { SavedLink } from "./savedLink.ts";
import type { SavedPokemon } from "./savedPokemon.ts";
import type { SavedUnderground } from "./savedUnderground.ts";
import type { SavedWorldBoss } from "./savedWorldBoss.ts";

/** The parts of the game's save that matter here, in its plain form. */
export interface PlainSave {
  mons: SavedPokemon[];
  dex: Record<string, SavedDexEntry>;
  under: SavedUnderground;
  adv: SavedAdventure;
  /** The uids of the team that fights: in the normal adventure, or in what `adv` names. */
  road: string[];
  /**
   * The uids of the Pokémon that are picked but not sent yet, for the Underground under
   * `under:<slot>`, and of the teams that the player last used against each boss.
   */
  eventTeams: Record<string, string[]>;
  /** When the game last saved, in milliseconds. */
  lastTick?: number;
  money?: number;
  /** The bag. */
  items: Record<string, number>;
  /** The regions that the player has traveled to. */
  travel?: { to: string[] };
  link?: SavedLink;
  /** The day care. The game takes those in it out of `mons`. */
  pension?: { mons: { mon: SavedPokemon }[] };
  /** Who is offered for a trade, and out of `mons` as well. */
  tradeOut?: { mon: SavedPokemon };
  /** Missing until the player has opened the event of the weekly world boss for the first time. */
  wb?: SavedWorldBoss;
}
