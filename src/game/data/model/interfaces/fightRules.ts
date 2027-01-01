/** The game's numbers for a fight, turn by turn. Chances and shares are from 0 to 1. */
export interface FightRules {
  /** The most Pokémon a team can have, except in the Underground. */
  teamSize: number;
  /** How often trainers with several Pokémon send two at once, against two. */
  doubleChance: number;
  criticalChance: number;
  criticalFactor: number;
  /** An attack never does better than this, however weak the target is against it. */
  highestEffect: number;
  /** How likely two, three, four and five hits are, for the moves where the game draws it. */
  hitOdds: readonly number[];
  struggleAccuracy: number;
  /** How often a Pokémon uses a move without damage, when it has one that would work. */
  statusMoveChance: number;
  /** For each condition the types that can't get it. */
  immuneTypes: Readonly<Record<string, readonly number[]>>;
  /** For each condition the stat that it weakens and what the stat is multiplied with. */
  weakenedStats: Readonly<Record<string, readonly (string | number)[]>>;
  /** So many turns burn and poison hurt, and so many a paralysis lasts. */
  hurtingTurns: number;
  paralysisTurns: number;
  paralyzedChance: number;
  thawChance: number;
  /** Position in the type chart: an attack of this type ends a freeze. */
  thawingType: number;
  confusedChance: number;
  /** These get less likely each time the same target gets one of them in a fight. */
  repeatedConditions: readonly string[];
  repeatFactor: number;
  lowestRepeatFactor: number;
  /** After so many rounds in a row without any damage or condition a fight ends, and after so many in all. */
  mostCalmRounds: number;
  mostRounds: number;
  /** Which part of its damage an opponent deals, by the game's kind of fight. */
  damageOfOpponents: Readonly<Record<string, number>>;
  /** So much more HP a boss has for each further place of the player's team. */
  bossHitPointsPerPlace: number;
  /** A boss loses its HP divided by this to burn and poison, and for so many turns. */
  bossHurtDivisor: number;
  bossHurtingTurns: number;
  /** So many turns a boss loses at most to one sleep or freeze, and for so many rounds it can't get another afterward. */
  bossMostLostTurns: number;
  bossLockPause: number;
  bossCounterBlockedChance: number;
  /** For each condition how many turns it lasts on a boss the first time, the second time and so on. */
  bossTurnsOfConditions: Readonly<Record<string, readonly number[]>>;
  /** A boss answers with its counter until it was hit so often by a full team, then it strikes everyone. */
  rageHits: number;
  counterPower: number;
  burstPower: number;
  /** What a legendary has in its zone when the zone names nothing else. */
  zoneHitPoints: number;
  zonePower: number;
  chapterRaidHitPoints: number;
  chapterRaidPower: number;
  /** An Elite boss: its HP and power, and by its tier what it loses to conditions and how likely it gets them. */
  eliteHitPoints: number;
  elitePower: number;
  eliteHurtDivisors: Readonly<Record<string, number>>;
  eliteResistances: Readonly<Record<string, number>>;
  /** Of the ranks above the tier of the boss only this share counts. */
  eliteShareOfHigherRanks: number;
  /** What the HP and the damage of a league trainer's Pokémon are multiplied with, next to the strength of the trainer. */
  leagueHitPoints: number;
  leagueDamage: number;
  /** A trainer with fewer Pokémon than a full team has more HP by this power of what is missing. */
  leagueSmallTeamExponent: number;
  /** The Pokémon that fights with the types, stats and attacks of the one before it. */
  copyingPokemon: number;
}
