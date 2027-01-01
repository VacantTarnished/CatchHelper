import type { Stat } from "../../../../stats/model/enums/stat";
import type { PokeblockBar } from "./pokeblockBar";
import type { PokeblockOpponent } from "./pokeblockOpponent";

/** The fight against the Pokéblock Boss, which goes by the clock and not by turns. All times are in seconds. */
export interface PokeblockFight {
  teamSize: number;
  /** After this time the boss ends the fight. */
  duration: number;
  /** The mean time between two attacks of one Pokémon. */
  timeBetweenAttacks: number;
  /** The time between two attacks is drawn: at least this share of the mean one, and up to so much more. */
  shortestPause: number;
  pauseSpread: number;
  /** When the first of the team attacks. The others follow one after the other, all within the time between two attacks. */
  firstAttack: number;
  /** Every so often one of the attacks is a special one, which does so many times the damage. */
  timeBetweenSpecials: number;
  specialFactor: number;
  /** When the first of the team makes its first special attack, and how far the first ones of the others spread, as shares of the time between two. */
  firstSpecialShare: number;
  specialSpread: number;
  /** After a special attack a Pokémon waits at least this long. */
  pauseAfterSpecial: number;
  timeBetweenStrikes: number;
  /** What a strike of the boss that hits everyone deals to each. */
  strikeOnAllFactor: number;
  movesThatHitAll: readonly string[];
  teamDamageFactor: number;
  bossDamageFactor: number;
  /** An attack of the team never does worse than this, however well the boss resists it. */
  lowestEffect: number;
  criticalChance: number;
  /** Every boss gets the same sum of base values, whatever its species has. */
  sumOfBaseStats: number;
  hitPointFactor: number;
  /** How much the stat rises that belongs to the taste of the day. Liking speed, the boss strikes more often instead. */
  likedStatFactor: number;
  /** By the picture of the taste of the day the stat that the taste belongs to. */
  statsByItem: Readonly<Record<string, Stat>>;
  /** The picture of a day with all tastes. */
  itemOfAllTastes: string;
  bars: readonly PokeblockBar[];
  barsOfAllTastes: readonly PokeblockBar[];
  bosses: readonly PokeblockOpponent[];
}
