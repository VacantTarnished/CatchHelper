import { createTeamMember } from "../fights/fighters";
import type { Fighter } from "../fights/model/interfaces/fighter";
import type { FightKind } from "../fights/model/interfaces/fightKind";
import type { WorkingMoves } from "../fights/model/interfaces/workingMoves";
import { findWorkingMoves } from "../fights/workingMoves";
import { RULES } from "../game/data/gameData";
import type { Move } from "../game/data/model/interfaces/move";
import type { StatusMove } from "../game/data/model/interfaces/statusMove";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import { listKeysInUse, switchAllOn } from "./switchedMoves";

/**
 * The Pokémon as one who does nothing but give the boss conditions: a Pokémon that has no attack on that hurts its opponent always uses a move that
 * gives a condition, and otherwise only in some turns. One attack has to stay on, so this needs one that the boss is immune to. All ways to do so, and
 * none when there is no such attack, or nothing to give.
 */
export function listStatusGivers(
  pokemon: OwnedPokemon,
  opponents: readonly Fighter[],
  kind: FightKind,
): OwnedPokemon[] {
  const allOn: OwnedPokemon = switchAllOn(pokemon);
  const fighter: Fighter = createTeamMember(allOn, kind);

  if (fighter.statusMoves.length === 0) {
    return [];
  }

  const working: WorkingMoves[] = findWorkingMoves(fighter, opponents, kind);
  const statusMoves: string[] = fighter.statusMoves
    .map(({ key }: StatusMove) => key)
    .filter((key: string) => working.some((moves: WorkingMoves) => moves.statusMoves.includes(key)));
  const attacks: string[] = fighter.attacks.map(({ key }: Move) => key);

  return listStatusMovesLeftOn(statusMoves).flatMap((leftOn: readonly string[]) =>
    listHarmlessAttacks(attacks, working).map((attack: string) => leaveOn(allOn, [...leftOn, attack])),
  );
}

/** Whether the Pokémon is one already, with the switches that it has or with none at all, against at least one form of the boss. */
export function isStatusGiver(pokemon: OwnedPokemon, opponents: readonly Fighter[], kind: FightKind): boolean {
  const fighter: Fighter = createTeamMember(pokemon, kind);

  return (
    fighter.statusMoves.length > 0 &&
    findWorkingMoves(fighter, opponents, kind).some(
      ({ attacks, statusMoves }: WorkingMoves) => attacks.length === 0 && statusMoves.length > 0,
    )
  );
}

/** Together, and each alone: of several that would work the game takes the last one learned, which needn't be the best one. */
function listStatusMovesLeftOn(statusMoves: readonly string[]): string[][] {
  if (statusMoves.length === 0) {
    return [];
  }

  const alone: string[][] = statusMoves.map((key: string) => [key]);

  return statusMoves.length === 1 ? alone : [[...statusMoves], ...alone];
}

/** The first one that no form of the boss is hurt by. Without such a one, the first for each form that is immune to any. */
function listHarmlessAttacks(attacks: readonly string[], working: readonly WorkingMoves[]): string[] {
  const harmless: string | undefined = attacks.find((attack: string) =>
    working.every((moves: WorkingMoves) => !moves.attacks.includes(attack)),
  );

  if (harmless !== undefined) {
    return [harmless];
  }

  const ofForms: string[] = working.flatMap(
    (moves: WorkingMoves) => attacks.find((attack: string) => !moves.attacks.includes(attack)) ?? [],
  );

  return [...new Set(ofForms)];
}

/** Everything else is off, also what the Pokémon only learns later, so that it stays one after it has reached a higher level. */
function leaveOn(pokemon: OwnedPokemon, leftOn: readonly string[]): OwnedPokemon {
  const keys: string[] = listKeysInUse({ ...pokemon, level: RULES.maxLevel });

  return { ...pokemon, switchedOffMoves: new Set(keys.filter((key: string) => !leftOn.includes(key))) };
}
