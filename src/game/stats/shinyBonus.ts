import { REGIONS, RULES, SPECIES } from "../data/gameData";
import type { Region } from "../data/model/interfaces/region";
import type { Species } from "../data/model/interfaces/species";
import type { ShinyBonuses } from "./model/types/shinyBonuses";

/** The more of a region's Pokémon a player has caught as shinies, the stronger all shinies of that region get. */
export function calculateShinyBonuses(caughtShinyIds: readonly number[]): ShinyBonuses {
  // A shiny form counts for its base form.
  const caught: Set<number> = new Set(caughtShinyIds.map((id: number) => SPECIES.get(id)?.base ?? id));

  return new Map(
    REGIONS.map(({ key, shinyIds }: Region) => {
      const share: number = shinyIds.filter((id: number) => caught.has(id)).length / shinyIds.length;
      const steps: number = Math.floor(share * RULES.shinyBonusSteps);

      return [key, (steps * RULES.shinyBonusMax) / RULES.shinyBonusSteps];
    }),
  );
}

export function getShinyBonus(species: Species, bonuses: ShinyBonuses): number {
  const number: number = species.base ?? species.id;
  const region: Region | undefined = REGIONS.find(
    ({ firstId, lastId }: Region) => number >= firstId && number <= lastId,
  );

  const bonus: number | undefined = region === undefined ? undefined : bonuses.get(region.key);

  return bonus ?? 0;
}
