import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import { getEntryAt } from "../lists/entryAt";
import { SwitchKind } from "./model/enums/switchKind";
import type { SwitchAdvice } from "./model/interfaces/switchAdvice";
import { describeSwitches, listKeysInUse, switchAllOn } from "./switchedMoves";
import { takeVersionsFrom } from "./versions";

/** What the player has to switch so that everyone in the team has the attacks that it was chosen with. Nothing for who has them. */
export function listSwitchAdvice(team: readonly OwnedPokemon[], owned: readonly OwnedPokemon[]): SwitchAdvice[] {
  const asNow: OwnedPokemon[] = takeVersionsFrom(owned, team);

  return team.flatMap((member: OwnedPokemon, place: number) => {
    const own: OwnedPokemon = getEntryAt(asNow, place);

    return describeSwitches(own) === describeSwitches(member) ? [] : [adviseOn(member, own)];
  });
}

function adviseOn(wanted: OwnedPokemon, own: OwnedPokemon): SwitchAdvice {
  if (wanted.switchedOffMoves.size > 0) {
    return { pokemon: wanted, kind: SwitchKind.LeaveOn, moves: listKeysInUse(wanted) };
  }

  const switchedOff: string[] = listKeysInUse(switchAllOn(own)).filter((key: string) => own.switchedOffMoves.has(key));

  // "All" says the same as their names, in fewer words.
  return {
    pokemon: wanted,
    kind: switchedOff.length === 1 ? SwitchKind.SwitchOn : SwitchKind.SwitchAllOn,
    moves: switchedOff,
  };
}
