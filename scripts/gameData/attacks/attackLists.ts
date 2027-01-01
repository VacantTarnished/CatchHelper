import type { Evolution } from "../pokedex/model/interfaces/evolution.ts";
import type { PokedexEntry } from "../pokedex/model/interfaces/pokedexEntry.ts";
import type { LearnedMove } from "../pokedex/model/types/learnedMove.ts";
import type { MoveRules } from "./moveRules.ts";
import { ForgottenMoves } from "./forgottenMoves.ts";
import type { AttackMove } from "./model/interfaces/attackMove.ts";
import type { LearnedAttack } from "./model/interfaces/learnedAttack.ts";
import type { LearnedStatusMove } from "./model/interfaces/learnedStatusMove.ts";
import type { MoveExceptions } from "./model/interfaces/moveExceptions.ts";
import type { StatusMove } from "./model/interfaces/statusMove.ts";

/** Up to this level the game takes an evolution for one that needs something else, such as an item. */
const NO_EVOLUTION_LEVEL: number = 1;
const ITEM_EVOLUTION_LEVEL: number = 20;
const LEVELS_BETWEEN_STAGES: number = 10;

/**
 * The attacks of every Pokémon, as the game puts them together when it starts: its own and those of its earlier stages, without
 * what it forgets, and with the game's exceptions. The game also spreads the levels a little further. That is left out here,
 * because it changes nothing at level 100 and little below.
 */
export class AttackLists {
  private readonly byId: ReadonlyMap<number, PokedexEntry>;
  private readonly evolutions: ReadonlyMap<number, Evolution>;
  private readonly rules: MoveRules;
  private readonly exceptions: MoveExceptions;
  private readonly forgottenMoves: ForgottenMoves;

  constructor(
    pokedex: readonly PokedexEntry[],
    evolutions: ReadonlyMap<number, Evolution>,
    rules: MoveRules,
    exceptions: MoveExceptions,
  ) {
    this.byId = new Map(pokedex.map((entry: PokedexEntry) => [entry.id, entry]));
    this.evolutions = evolutions;
    this.rules = rules;
    this.exceptions = exceptions;
    this.forgottenMoves = new ForgottenMoves(pokedex, evolutions, rules, exceptions.neverForgotten);
  }

  /** From the lowest level up. */
  getAttacks(entry: PokedexEntry): LearnedAttack[] {
    return [...this.getLevelsOfMoves(entry)]
      .flatMap(([name, level]: [string, number]) => {
        const move: AttackMove | undefined = this.rules.toAttackMove(name);

        return move === undefined ? [] : [{ level, move }];
      })
      .sort((one: LearnedAttack, other: LearnedAttack) => one.level - other.level);
  }

  /** From the lowest level up. Of those it could use in a fight, the game takes the last one. */
  getStatusMoves(entry: PokedexEntry): LearnedStatusMove[] {
    return [...this.getLevelsOfMoves(entry)]
      .flatMap(([name, level]: [string, number]) => {
        const move: StatusMove | undefined = this.rules.toStatusMove(name);

        return move === undefined ? [] : [{ level, move }];
      })
      .sort((one: LearnedStatusMove, other: LearnedStatusMove) => one.level - other.level);
  }

  private getLevelsOfMoves(entry: PokedexEntry): Map<string, number> {
    let levels: Map<string, number> = new Map();

    for (const stage of this.getStagesWithFinishedLists(entry)) {
      const levelsOfStageBefore: Map<string, number> = levels;
      levels = this.getLevelsByTheRules(stage);
      addMissingMoves(levels, levelsOfStageBefore);

      this.applyFinalLevels(levels, stage);
    }

    return levels;
  }

  /**
   * The stages whose finished lists it takes to make the one of this Pokémon, from the earliest to itself. For nearly all it is
   * only itself, because few take over the finished list of the stage before.
   */
  private getStagesWithFinishedLists(entry: PokedexEntry): PokedexEntry[] {
    const stages: PokedexEntry[] = [];
    let stage: PokedexEntry | undefined = entry;

    while (stage !== undefined) {
      stages.unshift(stage);
      stage = this.exceptions.learningFromStageBefore.has(stage.id) ? this.getStageBefore(stage.id) : undefined;
    }

    return stages;
  }

  private getLevelsByTheRules(entry: PokedexEntry): Map<string, number> {
    const learned: LearnedMove[] = [];
    const levels: Map<string, number> = new Map();
    const seen: Set<string> = new Set(this.exceptions.leftOut.get(entry.id));

    for (const stage of this.getStages(entry)) {
      for (const [listedLevel, name] of stage.learned) {
        if (!seen.has(name) && this.rules.canBeLearned(name)) {
          const level: number = listedLevel === 0 ? this.getEvolutionLevel(stage.id) : listedLevel;
          seen.add(name);
          learned.push([listedLevel, name]);
          levels.set(name, this.rules.getLearnLevel(name, level));
        }
      }
    }

    for (const forgotten of this.forgottenMoves.getForgottenMoves(entry, learned)) {
      levels.delete(forgotten);
    }

    return levels;
  }

  /** The Pokémon itself, then what it evolved from, back to the first stage. */
  private getStages(entry: PokedexEntry): PokedexEntry[] {
    if (this.exceptions.learningFromStageBefore.has(entry.id)) {
      return [entry];
    }

    const stages: PokedexEntry[] = [entry];
    const evolvesLikeItsBase: boolean = entry.mega || (!this.evolutions.has(entry.id) && !entry.learnsAlone);
    let earlier: PokedexEntry | undefined = this.getStageBefore(evolvesLikeItsBase ? entry.baseId : entry.id);

    while (earlier !== undefined) {
      stages.push(earlier);
      earlier = this.getStageBefore(earlier.id);
    }

    return stages;
  }

  private getStageBefore(id: number): PokedexEntry | undefined {
    const evolution: Evolution | undefined = this.evolutions.get(id);

    return evolution === undefined ? undefined : this.byId.get(evolution.fromPokemonId);
  }

  /**
   * Moves listed at level 0 are learned when the Pokémon evolves.
   * An evolution without a level of its own counts as some levels after the one before it.
   */
  private getEvolutionLevel(id: number): number {
    let evolutionsWithoutLevel: number = 0;
    let evolution: Evolution | undefined = this.evolutions.get(id);

    while (evolution !== undefined && evolution.level <= NO_EVOLUTION_LEVEL) {
      evolutionsWithoutLevel++;
      evolution = this.evolutions.get(evolution.fromPokemonId);
    }

    let level: number = evolution?.level ?? 0;

    for (let count: number = 0; count < evolutionsWithoutLevel; count++) {
      level = Math.max(ITEM_EVOLUTION_LEVEL, level + LEVELS_BETWEEN_STAGES);
    }

    return level;
  }

  /** The levels that the game sets itself in the end, also for moves that the Pokémon would not have otherwise. */
  private applyFinalLevels(levels: Map<string, number>, entry: PokedexEntry): void {
    const { finalLevels }: MoveExceptions = this.exceptions;
    const ownLevels: readonly LearnedMove[] | undefined = finalLevels.get(entry.id);

    if (ownLevels !== undefined || !entry.mega) {
      setLevels(levels, ownLevels ?? []);

      return;
    }

    // A mega without levels of its own takes over what its Pokémon got, but only what it has nothing as good for.
    for (const [level, name] of finalLevels.get(entry.baseId) ?? []) {
      if (!levels.has(name) && !this.hasAsGoodAttack(levels, entry, [level, name])) {
        levels.set(name, level);
      }
    }
  }

  private hasAsGoodAttack(
    levels: ReadonlyMap<string, number>,
    { stats }: PokedexEntry,
    [highestLevel, move]: LearnedMove,
  ): boolean {
    const type: string = this.rules.getTypeOf(move);
    const hit: number = this.rules.calculateUsualHit(move, stats);

    return [...levels].some(
      ([name, level]: [string, number]) =>
        level <= highestLevel &&
        this.rules.canBeForgotten(name) &&
        this.rules.getTypeOf(name) === type &&
        this.rules.calculateUsualHit(name, stats) >= hit,
    );
  }
}

function setLevels(levels: Map<string, number>, learned: readonly LearnedMove[]): void {
  for (const [level, name] of learned) {
    levels.set(name, level);
  }
}

function addMissingMoves(levels: Map<string, number>, levelsOfStageBefore: ReadonlyMap<string, number>): void {
  for (const [name, level] of levelsOfStageBefore) {
    if (!levels.has(name)) {
      levels.set(name, level);
    }
  }
}
