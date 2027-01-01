import { TYPE_CHART } from "../../../src/game/data/gameData";
import type { Move } from "../../../src/game/data/model/interfaces/move";
import type { Species } from "../../../src/game/data/model/interfaces/species";
import { NO_TASTE } from "../../../src/game/stats/battleStats";
import type { BattleStats } from "../../../src/game/stats/model/interfaces/battleStats";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import type { FighterChanges } from "./model/interfaces/fighterChanges";

// Fighters that no Pokémon of the game changes, so that a test can say what comes out by hand.

/** Normal does neither well nor badly against itself. */
export const NORMAL: number = 0;
const MADE_UP_ID: number = 1_000_000;

/** At level 100, with 100 of every stat. An attack with a power of 100 then does 84 plus 2, before luck. */
export function createMadeUpFighter({ types = [NORMAL], level = 100, id, ...changes }: FighterChanges = {}): Fighter {
  const species: Species = { id: id ?? MADE_UP_ID, types, stats: [100, 100, 100, 100, 100, 100], attacks: [] };
  const stats: BattleStats = {
    hitPoints: 1000,
    attack: 100,
    defense: 100,
    specialAttack: 100,
    specialDefense: 100,
    speed: 100,
    ...changes.stats,
  };

  return {
    sources: { species, level, rank: 0, shinyBonus: 0, taste: NO_TASTE },
    ownLevel: level,
    switchedOffMoves: new Set(),
    attacks: changes.attacks ?? [createAttack()],
    statusMoves: changes.statusMoves ?? [],
    teamStrength: changes.teamStrength ?? 1,
    stats,
  };
}

/** Of a type that neither of the made-up ones has, so that it isn't stronger for being the attacker's own. */
export function createAttack(changes: Partial<Move> = {}): Move {
  const power: number = changes.power ?? 100;

  return {
    key: "made-up",
    type: findNeutralType(),
    physical: true,
    strength: power,
    sameTypeStrength: power * 1.5,
    power,
    accuracy: 100,
    hits: [power],
    hasDrawnHits: false,
    ...changes,
  };
}

function findNeutralType(): number {
  return findTypeWithEffect(1);
}

/** A type other than normal that does so well against normal: 0, 1 or 2. */
export function findTypeWithEffect(effect: number): number {
  const type: number = TYPE_CHART.findIndex(
    (effects: readonly number[], index: number) => index !== NORMAL && effects[NORMAL] === effect,
  );

  if (type === -1) {
    throw new Error(`No type does ${effect} against normal.`);
  }

  return type;
}
