import { isArceus } from "../game/arceus/arceusForms";
import type { Expedition } from "../game/save/model/interfaces/expedition";
import type { FightSave } from "../game/save/model/interfaces/fightSave";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { Portions } from "../pacing/portions";
import { describeTraits } from "../picks/traits";

/**
 * A text that is the same as long as every fight would work out the same from the save. The game saves every few seconds, so the save itself
 * is nearly always another one: with a bit more money, XP and play time.
 */
export async function describeFightSave(save: FightSave, portions: Portions): Promise<string> {
  const { pokemon, underground, speed, linkedRegion }: FightSave = save;

  return JSON.stringify([
    // Which of two equally good ones is chosen can depend on their order.
    await portions.map(pokemon, describePokemon),
    // For these the order means nothing.
    underground.expeditions.flatMap(({ uids }: Pick<Expedition, "uids">) => uids).sort(),
    // An Arceus that is away keeps its other forms from fighting.
    underground.expeditions
      .flatMap(({ members }: Pick<Expedition, "members">) => members)
      .filter(({ species }: OwnedPokemon) => isArceus(species))
      .map(({ shiny }: OwnedPokemon) => shiny)
      .sort(),
    describeResting(save.uidsRestingFromFirstShield),
    describeResting(save.uidsRestingFromSecondShield),
    save.worldBossWeek,
    speed,
    linkedRegion,
  ]);
}

/** All but the XP since the last level, which make nobody stronger. */
function describePokemon(pokemon: OwnedPokemon): string {
  return JSON.stringify([pokemon.uid, pokemon.homeRegion, describeTraits(pokemon)]);
}

/** Nobody who rests isn't the same as not knowing it. */
function describeResting(uids: ReadonlySet<string> | undefined): string[] | undefined {
  return uids && [...uids].sort();
}
