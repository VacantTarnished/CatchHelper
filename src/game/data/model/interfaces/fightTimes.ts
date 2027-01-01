import type { WaitingTime } from "./waitingTime";

/** How long the game shows what happens in its fights, to a player who watches. */
export interface FightTimes {
  /** By the speed that the player has chosen, how many times as fast as the slowest the game then really is. */
  paces: Readonly<Record<string, number>>;
  /** What the game waits after every turn, also after one that was lost, and after Pokémon were sent. */
  turn: WaitingTime;
  /** An attack until its damage is shown, without what else there is to say about it. */
  hit: WaitingTime;
  /** The line that says that a hit was critical, very effective or not, or how many hits there were. */
  remark: WaitingTime;
  /** Each hit after the first one of the same attack. */
  furtherHit: WaitingTime;
  /** Also an attack that does nothing to its target. */
  miss: WaitingTime;
  /** A move without damage, until it works or fails. */
  statusMove: WaitingTime;
  failure: WaitingTime;
  /** A condition that a Pokémon gets from a move without damage, or as the side effect of an attack. */
  conditionByStatusMove: WaitingTime;
  conditionByAttack: WaitingTime;
  conditionEnd: WaitingTime;
  lostTurn: WaitingTime;
  /** What burn, poison and confusion do to a Pokémon. */
  hurt: WaitingTime;
  /** The strike of a boss against everyone at once. */
  strikeOnAll: WaitingTime;
  /** A boss that takes another form during the fight. */
  formChange: WaitingTime;
  /** One of the player's Pokémon or a boss that faints, and one of a trainer, which is also called back. */
  faint: WaitingTime;
  faintOfTrainer: WaitingTime;
  /** Somebody who comes in during a fight. The player's own one takes the place of another, which is called back first. */
  ownSent: WaitingTime;
  opponentSent: WaitingTime;
  /** The beginning of a fight against a boss with a whole team. */
  bossStart: WaitingTime;
  /** One trainer of a league: the way to the rest and the rest itself, how the fight begins, and how the trainer gives up. */
  rest: WaitingTime;
  trainerStart: WaitingTime;
  trainerEnd: WaitingTime;
}
