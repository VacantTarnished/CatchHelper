import { areOnSameSide } from "../../availability/linkedRegions";
import type { Journey } from "../../game/save/model/interfaces/journey";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../game/save/model/interfaces/save";
import { LinkSide } from "../../game/save/model/enums/linkSide";
import { canStillEvolve } from "../../game/stats/ranks";
import { logOnce } from "../../logging/logOnce";
import type { DayCareWay } from "../model/enums/dayCareWay";
import type { LevelingAdvice } from "../model/interfaces/levelingAdvice";
import type { LevelingPlan } from "../model/interfaces/levelingPlan";
import { findDayCareWay, listShinyFamily } from "./dayCare";
import { planLeveling } from "./levelingPlan";

/** What to tell about the Pokémon whose card is open. Nothing when there is nothing to tell, or when it could be one of several that differ. */
export function adviseForAll(
  candidates: readonly OwnedPokemon[],
  save: Save,
  canRankUp: boolean,
): LevelingAdvice | undefined {
  const [first]: readonly OwnedPokemon[] = candidates;

  if (first === undefined) {
    return undefined;
  }

  // They look the same on the card, so all of them are of the same family.
  const shinyFamily: readonly OwnedPokemon[] = listShinyFamily(first, save);
  const all: (LevelingAdvice | undefined)[] = candidates.map((pokemon: OwnedPokemon) =>
    adviseFor(pokemon, save, shinyFamily, canRankUp),
  );

  if (!areAllEqual(all)) {
    logOnce("Several Pokémon look the same on the game's card, so CatchHelper doesn't say how to level that one.");

    return undefined;
  }

  return all[0];
}

/** Whether the player would read the same for all of them, so that it doesn't matter whose card it is. */
function areAllEqual(all: readonly (LevelingAdvice | undefined)[]): boolean {
  return new Set(all.map((advice: LevelingAdvice | undefined) => JSON.stringify(advice))).size <= 1;
}

function adviseFor(
  pokemon: OwnedPokemon,
  save: Save,
  shinyFamily: readonly OwnedPokemon[],
  canRankUp: boolean,
): LevelingAdvice | undefined {
  const plan: LevelingPlan | undefined = planFor(pokemon, save);
  const losesEvolution: boolean = canRankUp && canStillEvolve(pokemon);

  if (plan === undefined && !losesEvolution) {
    return undefined;
  }

  const dayCare: DayCareWay | undefined = plan && findDayCareWay(pokemon, shinyFamily, save.journey?.link?.to);

  return { readable: true, plan, dayCare, losesEvolution };
}

function planFor(pokemon: OwnedPokemon, { journey, items }: Save): LevelingPlan | undefined {
  if (journey === undefined) {
    logOnce("The save doesn't say how far the player has got, so CatchHelper doesn't say how to level a Pokémon.");

    return undefined;
  }

  if (items === undefined) {
    logOnce("The save doesn't say what is in the bag, so CatchHelper doesn't say how to level a Pokémon.");

    return undefined;
  }

  return canUseBag(pokemon, journey) ? planLeveling(pokemon, journey, items) : undefined;
}

/** The bag of one side of two linked regions is only for the Pokémon of that side. */
function canUseBag({ homeRegion }: OwnedPokemon, { link }: Journey): boolean {
  return (
    link === undefined || areOnSameSide(homeRegion, link.side === LinkSide.NewRegion ? link.to : link.from, link.to)
  );
}
