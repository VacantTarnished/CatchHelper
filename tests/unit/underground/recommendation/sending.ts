import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import type { TeamAdvice } from "../../../../src/underground/logic/recommendation/model/interfaces/teamAdvice";
import { createExpedition } from "../../../testPage/saves/expeditions";
import type { PlainSave } from "../../../testPage/saves/model/interfaces/plainSave";
import type { SavedExpedition } from "../../../testPage/saves/model/interfaces/savedExpedition";
import type { SavedPokemon } from "../../../testPage/saves/model/interfaces/savedPokemon";
import { NOW } from "../../madeUp/days";

export function getUids(team: readonly OwnedPokemon[]): string[] {
  return team.map(({ uid }: OwnedPokemon) => uid);
}

export function getAdviceOf(teams: readonly TeamAdvice[], slot: number): TeamAdvice {
  const found: TeamAdvice | undefined = teams.find((team: TeamAdvice) => team.slot === slot);

  if (found === undefined) {
    throw new Error(`Slot ${slot} has no team.`);
  }

  return found;
}

/** Sends the recommended team as a player does, who may pick the three in another order. */
export function sendTeam(save: PlainSave, { slot, theme, team, floors }: TeamAdvice): PlainSave {
  const uids: string[] = getUids(team).toReversed();
  const mons: SavedPokemon[] = uids.flatMap((uid: string) =>
    save.mons.filter((pokemon: SavedPokemon) => pokemon.uid === uid),
  );
  const sent: SavedExpedition = createExpedition(slot, theme.key, mons, floors.start, NOW.getTime());

  return {
    ...save,
    mons: save.mons.filter(({ uid }: SavedPokemon) => !uids.includes(uid)),
    under: {
      ...save.under,
      sent: save.under.sent + 1,
      used: { ...save.under.used, ...Object.fromEntries(uids.map((uid: string) => [uid, 1])) },
      slots: [...save.under.slots, sent],
    },
  };
}
