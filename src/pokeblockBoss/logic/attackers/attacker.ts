import { RULES } from "../../../game/data/gameData";
import type { Move } from "../../../game/data/model/interfaces/move";
import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import { calculateBattleStats } from "../../../game/stats/battleStats";
import type { BattleStats } from "../../../game/stats/model/interfaces/battleStats";
import { getGroupKey } from "../../../teams/teamRules";
import type { BossBar } from "../boss/model/interfaces/bossBar";
import type { BossMove } from "../boss/model/interfaces/bossMove";
import type { DayBoss } from "../boss/model/interfaces/dayBoss";
import { chooseAttack } from "./chosenAttack";
import { calculateDamageOfBoss, calculateDamageToBoss } from "./damage";
import type { Attacker } from "./model/interfaces/attacker";
import type { HitSide } from "./model/interfaces/hitSide";

/** Works out what a Pokémon and the boss do to each other, once for every bar. */
export function createAttacker(pokemon: OwnedPokemon, boss: DayBoss): Attacker {
  const { types }: OwnedPokemon["species"] = pokemon.species;
  const stats: BattleStats = calculateBattleStats(pokemon);
  const attack: Move | undefined = chooseAttack(pokemon, boss.types);
  const ownSide: HitSide = { level: Math.min(pokemon.level, RULES.maxLevel), types, stats };
  const bossSides: HitSide[] = boss.bars.map(({ level, stats: bossStats }: BossBar) => ({
    level,
    types: boss.types,
    stats: bossStats,
  }));

  return {
    pokemon,
    group: getGroupKey(pokemon),
    hitPoints: stats.hitPoints,
    damageByBar: bossSides.map((bossSide: HitSide) => calculateDamageToBoss(attack, ownSide, bossSide)),
    harmByBar: bossSides.map((bossSide: HitSide) =>
      boss.moves.map((move: BossMove) => calculateDamageOfBoss(move, bossSide, ownSide)),
    ),
  };
}
