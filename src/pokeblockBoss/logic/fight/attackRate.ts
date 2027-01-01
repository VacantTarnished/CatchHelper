import { POKEBLOCK_FIGHT } from "../../../game/data/bosses/pokeblockFight";

/**
 * How many usual attacks a Pokémon makes in a second on average, where a special one counts as many as it is worth.
 * The game gives all Pokémon the same times.
 */
export const ATTACKS_PER_SECOND: number = calculateAttacksPerSecond();

function calculateAttacksPerSecond(): number {
  const { timeBetweenAttacks, timeBetweenSpecials, specialFactor, pauseAfterSpecial }: typeof POKEBLOCK_FIGHT =
    POKEBLOCK_FIGHT;
  // A special attack only puts off the next usual one when that would come during the pause, and then by what is left of the pause.
  const chanceOfDelay: number = pauseAfterSpecial / timeBetweenAttacks;
  const meanDelay: number = pauseAfterSpecial / 2;
  const usualAttacks: number = (timeBetweenSpecials - chanceOfDelay * meanDelay) / timeBetweenAttacks;

  return (usualAttacks + specialFactor) / timeBetweenSpecials;
}
