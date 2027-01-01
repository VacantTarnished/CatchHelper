import { createOpponent } from "../../../fights/fighters";
import { UNDERGROUND_FIGHT } from "../../../fights/fightKinds";
import type { Fighter } from "../../../fights/model/interfaces/fighter";
import { RULES, TYPE_CHART } from "../../../game/data/gameData";
import type { Theme } from "../../../game/data/model/interfaces/theme";
import { calculateLevelFactor } from "../../../game/stats/levelFactor";
import { TYPELESS, calculateEffect } from "../../../game/types/typeEffect";
import { getEntryAt } from "../../../lists/entryAt";
import type { Portions } from "../../../pacing/portions";
import type { StrongestAttack } from "./model/interfaces/strongestAttack";
import type { Threats } from "./model/interfaces/threats";
import { getStrongestAttacks } from "./strongestAttacks";

const ATTACKING_TYPES: readonly number[] = [...TYPE_CHART.keys(), TYPELESS];
const WILD_SHARE: number = 0.5;
const GUARDS_SHARE: number = 0.5;

/** They depend on the game's data alone, so they are kept once they were needed. */
const knownOpponents: Map<Theme, ThemeOpponents> = new Map();

/**
 * A quick look at how well a Pokémon does against everyone that an expedition of one theme can meet: the wild Pokémon first,
 * then the guards of every tenth floor. All are as around floor 100, at the highest level and without a rank. It leaves out
 * speed, luck and conditions, so that all Pokémon of a player can be compared at once.
 * The lists of numbers have one entry for each opponent.
 */
export class ThemeOpponents {
  /** How much the opponents threaten a Pokémon depends only on its types, and many share those. */
  private readonly threatsByTypes: Map<string, Threats> = new Map();

  private constructor(
    private readonly opponentAttacks: readonly (readonly StrongestAttack[])[],
    /** How much each opponent counts. Together the guards count as much as all wild Pokémon. */
    readonly weights: Float64Array,
    /**
     * Which share of an opponent's HP one unit of an attack's force takes, by the attack's type: how well the type does,
     * divided by the opponent's defense and HP.
     */
    private readonly physicalEffects: readonly Float64Array[],
    private readonly specialEffects: readonly Float64Array[],
  ) {}

  static async get(theme: Theme, portions: Portions): Promise<ThemeOpponents> {
    const known: ThemeOpponents | undefined = knownOpponents.get(theme);

    if (known !== undefined) {
      return known;
    }

    const opponents: ThemeOpponents = await ThemeOpponents.create(theme, portions);
    knownOpponents.set(theme, opponents);

    return opponents;
  }

  static async create(theme: Theme, portions: Portions): Promise<ThemeOpponents> {
    const wild: Fighter[] = await portions.map(theme.opponents, (id: number) => createTypicalOpponent(id, 1));
    const guards: Fighter[] = await portions.map(theme.guards, (id: number) =>
      createTypicalOpponent(id, RULES.guardFactor),
    );
    const opponents: Fighter[] = [...wild, ...guards];
    const weights: Float64Array = Float64Array.from(opponents, (_: Fighter, index: number) =>
      index < wild.length ? WILD_SHARE / wild.length : GUARDS_SHARE / guards.length,
    );
    const physicalEffects: Float64Array[] = await portions.map(ATTACKING_TYPES, (type: number) =>
      Float64Array.from(
        opponents,
        ({ sources, stats }: Fighter) => calculateEffect(type, sources.species.types) / stats.defense / stats.hitPoints,
      ),
    );
    const specialEffects: Float64Array[] = await portions.map(ATTACKING_TYPES, (type: number) =>
      Float64Array.from(
        opponents,
        ({ sources, stats }: Fighter) =>
          calculateEffect(type, sources.species.types) / stats.specialDefense / stats.hitPoints,
      ),
    );
    const attacks: StrongestAttack[][] = await portions.map(opponents, getStrongestAttacks);

    return new ThemeOpponents(attacks, weights, physicalEffects, specialEffects);
  }

  /**
   * For each opponent about how many of its kind the Pokémon beats one after the other before it faints. It is only for comparing Pokémon.
   */
  calculateWins(fighter: Fighter): Float64Array {
    const { sources, stats }: Fighter = fighter;
    const { species, level }: Fighter["sources"] = sources;
    const { physicalForces, specialForces }: Threats = this.getThreats(species.types);
    const advantage: number = RULES.levelGap ** (level - RULES.maxLevel);
    const dealtFactor: number = calculateLevelFactor(level) * advantage;
    const takenFactor: number = (UNDERGROUND_FIGHT.opponentDamage * calculateLevelFactor(RULES.maxLevel)) / advantage;
    const wins: Float64Array = this.calculateStrongestHits(getStrongestAttacks(fighter));

    for (let index: number = 0; index < wins.length; index++) {
      const physicalHit: number = (physicalForces[index] ?? 0) / stats.defense;
      const specialHit: number = (specialForces[index] ?? 0) / stats.specialDefense;
      const hitsSurvived: number = stats.hitPoints / (takenFactor * Math.max(physicalHit, specialHit));
      const shareTakenPerHit: number = dealtFactor * (wins[index] ?? 0);

      wins[index] = hitsSurvived * shareTakenPerHit;
    }

    return wins;
  }

  private getThreats(types: readonly number[]): Threats {
    const key: string = types.join();
    const known: Threats | undefined = this.threatsByTypes.get(key);

    if (known !== undefined) {
      return known;
    }

    const threats: Threats = {
      physicalForces: Float64Array.from(this.opponentAttacks, (attacks: readonly StrongestAttack[]) =>
        getStrongestForce(attacks, true, types),
      ),
      specialForces: Float64Array.from(this.opponentAttacks, (attacks: readonly StrongestAttack[]) =>
        getStrongestForce(attacks, false, types),
      ),
    };
    this.threatsByTypes.set(key, threats);

    return threats;
  }

  private calculateStrongestHits(attacks: readonly StrongestAttack[]): Float64Array {
    const hits: Float64Array = new Float64Array(this.weights.length);

    for (const { type, physical, force } of attacks) {
      const effects: Float64Array = getEntryAt(physical ? this.physicalEffects : this.specialEffects, type);

      for (let index: number = 0; index < hits.length; index++) {
        const hit: number = force * (effects[index] ?? 0);

        if (hit > (hits[index] ?? 0)) {
          hits[index] = hit;
        }
      }
    }

    return hits;
  }
}

function createTypicalOpponent(id: number, statFactor: number): Fighter {
  return createOpponent({ id, level: RULES.maxLevel, statFactor }, UNDERGROUND_FIGHT);
}

function getStrongestForce(attacks: readonly StrongestAttack[], physical: boolean, types: readonly number[]): number {
  let strongest: number = 0;

  for (const attack of attacks) {
    if (attack.physical === physical) {
      strongest = Math.max(strongest, attack.force * calculateEffect(attack.type, types));
    }
  }

  return strongest;
}
