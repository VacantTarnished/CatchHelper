import type { Evolution } from "../pokedex/model/interfaces/evolution.ts";
import type { PokedexEntry } from "../pokedex/model/interfaces/pokedexEntry.ts";
import type { LearnedMove } from "../pokedex/model/types/learnedMove.ts";
import type { MoveRules } from "./moveRules.ts";

const ONE_FAMILY: number = 1;

/**
 * The moves that the game takes out of a Pokémon's list when it starts: those that come after a move of the same type that
 * hits at least as hard. Moves that only one family learns always stay, and so do a few that the game names itself.
 */
export class ForgottenMoves {
  private readonly familiesByMove: Map<string, Set<number>> = new Map();
  private readonly evolutions: ReadonlyMap<number, Evolution>;
  private readonly rules: MoveRules;
  private readonly neverForgotten: ReadonlyMap<number, readonly string[]>;

  constructor(
    pokedex: readonly PokedexEntry[],
    evolutions: ReadonlyMap<number, Evolution>,
    rules: MoveRules,
    neverForgotten: ReadonlyMap<number, readonly string[]>,
  ) {
    this.evolutions = evolutions;
    this.rules = rules;
    this.neverForgotten = neverForgotten;

    for (const { baseId, learned } of pokedex) {
      const family: number = this.getFirstStage(baseId);

      for (const [, move] of learned) {
        this.familiesByMove.set(move, (this.familiesByMove.get(move) ?? new Set()).add(family));
      }
    }
  }

  private getFirstStage(id: number): number {
    let firstStage: number = id;
    let evolution: Evolution | undefined = this.evolutions.get(id);

    while (evolution !== undefined) {
      firstStage = evolution.fromPokemonId;
      evolution = this.evolutions.get(firstStage);
    }

    return firstStage;
  }

  /** Of all moves that this Pokémon and its earlier stages learn. */
  getForgottenMoves(pokemon: PokedexEntry, learned: readonly LearnedMove[]): Set<string> {
    const forgotten: Set<string> = new Set();
    const hardestByType: Map<string, number> = new Map();
    const kept: readonly string[] = this.neverForgotten.get(pokemon.id) ?? [];
    const getHit: (move: string) => number = (move: string) => this.rules.calculateUsualHit(move, pokemon.stats);
    const inOrder: LearnedMove[] = learned
      .filter(([listedLevel, move]: LearnedMove) => listedLevel > 0 && this.rules.canBeForgotten(move))
      .map(([listedLevel, move]: LearnedMove): LearnedMove => [this.rules.getLearnLevel(move, listedLevel), move])
      .sort(
        ([level, move]: LearnedMove, [otherLevel, other]: LearnedMove) =>
          level - otherLevel || getHit(move) - getHit(other),
      );

    for (const [, move] of inOrder) {
      const type: string = this.rules.getTypeOf(move);
      const hit: number = getHit(move);

      if (hit > (hardestByType.get(type) ?? 0)) {
        hardestByType.set(type, hit);
      } else if (this.isLearnedBySeveralFamilies(move) && !kept.includes(move)) {
        forgotten.add(move);
      }
    }

    return forgotten;
  }

  private isLearnedBySeveralFamilies(move: string): boolean {
    const familyCount: number = this.familiesByMove.get(move)?.size ?? 0;

    return familyCount > ONE_FAMILY;
  }
}
