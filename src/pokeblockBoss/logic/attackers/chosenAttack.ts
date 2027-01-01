import type { Move } from "../../../game/data/model/interfaces/move";
import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import { getMovesInUse } from "../../../game/moves/movesInUse";
import { calculateEffect } from "../../../game/types/typeEffect";

const SAME_EFFECT_ON_ALL: number = 1;

/**
 * The one attack that a Pokémon uses against the boss from beginning to end. The game chooses it by the base values of the species
 * and knows nothing of the boss's defenses there. When the boss is immune to all of them, the one that is strongest by itself is
 * taken. Nothing for a Pokémon without any attack.
 */
export function chooseAttack(pokemon: OwnedPokemon, bossTypes: readonly number[]): Move | undefined {
  const { species, level, switchedOffMoves }: OwnedPokemon = pokemon;
  const attacks: readonly Move[] = getMovesInUse(species, level, switchedOffMoves).attacks;

  return (
    findStrongest(pokemon, attacks, ({ type }: Move) => calculateEffect(type, bossTypes)) ??
    findStrongest(pokemon, attacks, () => SAME_EFFECT_ON_ALL)
  );
}

function findStrongest(
  { species }: OwnedPokemon,
  attacks: readonly Move[],
  getEffect: (move: Move) => number,
): Move | undefined {
  const [, attack = 0, , specialAttack = 0]: readonly number[] = species.stats;
  let strongest: Move | undefined;
  let highestWorth: number = 0;

  for (const move of attacks) {
    const strength: number = species.types.includes(move.type) ? move.sameTypeStrength : move.strength;
    const worth: number = strength * getEffect(move) * (move.physical ? attack : specialAttack);

    if (worth > highestWorth) {
      highestWorth = worth;
      strongest = move;
    }
  }

  return strongest;
}
