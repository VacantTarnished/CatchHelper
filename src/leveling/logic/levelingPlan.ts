import { RARE_CANDY, LEVELING_RULES } from "../../game/data/leveling/levelingRules";
import type { ExpCandy } from "../../game/data/leveling/model/interfaces/expCandy";
import type { Journey } from "../../game/save/model/interfaces/journey";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { CandyChoice } from "../model/interfaces/candyChoice";
import type { CandyCount } from "../model/interfaces/candyCount";
import type { LevelingPlan } from "../model/interfaces/levelingPlan";
import type { LevelStep } from "../model/interfaces/levelStep";
import { chooseExpCandies } from "./expCandies";
import { getLevelCap } from "./levelCap";
import { getCandyXp, getXpToNextLevel } from "./levelCosts";
import type { OfferedCandy } from "./model/interfaces/offeredCandy";
import { countBadges, findCurrentRegion } from "./story";

/** So many of the largest Exp. Candy does a level have to cost before a Rare Candy, which is far harder to get, is used for it. */
const LARGEST_CANDIES_FOR_RARE_ONE: number = 5;

/**
 * Exp. Candies up to where a level costs so much that a Rare Candy is worth it. Those that the player owns go onto the last levels, which
 * cost the most. Nothing when the Pokémon can't get any higher at the moment.
 */
export function planLeveling(
  pokemon: OwnedPokemon,
  journey: Journey,
  items: ReadonlyMap<string, number>,
): LevelingPlan | undefined {
  const target: number = getLevelCap(pokemon.homeRegion, journey);

  if (pokemon.shownLevel >= target) {
    return undefined;
  }

  const region: string = findCurrentRegion(journey);
  const offers: readonly OfferedCandy[] = listOffers(region, journey, items);
  const expensiveLevels: number = countExpensiveLevels(pokemon, target, region);
  const rareCandies: number = Math.min(items.get(RARE_CANDY) ?? 0, expensiveLevels);
  const firstByRareCandy: number = target - rareCandies;
  const expCandies: CandyChoice | undefined = chooseExpCandies(sumXpBetween(pokemon, firstByRareCandy, region), offers);

  if (expCandies === undefined) {
    return undefined;
  }

  const steps: LevelStep[] = [
    { from: pokemon.level, to: firstByRareCandy, candies: expCandies.candies },
    { from: firstByRareCandy, to: target, candies: [{ key: RARE_CANDY, count: rareCandies }] },
  ];

  const xpBelowExpensive: number = sumXpBetween(pokemon, target - expensiveLevels, region);
  const missingRare: number = expensiveLevels - rareCandies;

  return {
    target,
    steps: steps.filter(({ from, to }: LevelStep) => from < to),
    missing: expCandies.missing,
    missingWithRareCandies:
      expCandies.missing && missingRare > 0
        ? listMissing(missingRare, chooseExpCandies(xpBelowExpensive, offers))
        : undefined,
  };
}

/** The levels on the way that are worth a Rare Candy. They are the last ones, because each level costs more than the one before. */
function countExpensiveLevels(pokemon: OwnedPokemon, target: number, region: string): number {
  const largestXp: number = Math.max(...LEVELING_RULES.expCandies.map(({ xp }: ExpCandy) => getCandyXp(xp, region)));
  let first: number = target;

  while (first > pokemon.level && isWorthRareCandy(pokemon, first - 1, region, largestXp)) {
    first -= 1;
  }

  return target - first;
}

/**
 * What is still missing counts in whole candies. The last Exp. Candy for the levels before gives a bit more than they need, so the first one
 * for a Rare Candy can begin with that.
 * If the exact XP counted, the level would be worth none any more, and the advice would change while the player follows it.
 */
function isWorthRareCandy(pokemon: OwnedPokemon, level: number, region: string, largestXp: number): boolean {
  const wholeLevelXp: number = getXpToNextLevel(level, pokemon.rank, region);
  const missingCandies: number = Math.ceil(getMissingXp(pokemon, level, region) / largestXp);

  return wholeLevelXp >= LARGEST_CANDIES_FOR_RARE_ONE * largestXp && missingCandies >= LARGEST_CANDIES_FOR_RARE_ONE;
}

/** From a level to the next one. What the Pokémon already has of its present level is not needed again, and a Rare Candy doesn't give it either. */
function getMissingXp({ level, xp, rank }: OwnedPokemon, from: number, region: string): number {
  const gained: number = from === level ? xp : 0;

  return Math.max(0, getXpToNextLevel(from, rank, region) - gained);
}

function listMissing(rareCandies: number, expCandies: CandyChoice | undefined): CandyCount[] {
  const missing: CandyCount[] = [{ key: RARE_CANDY, count: rareCandies }];

  if (expCandies?.missing !== undefined) {
    missing.push({ key: expCandies.missing.key, count: expCandies.missing.count });
  }

  return missing;
}

function sumXpBetween(pokemon: OwnedPokemon, target: number, region: string): number {
  let sum: number = 0;

  for (let reached: number = pokemon.level; reached < target; reached += 1) {
    sum += getMissingXp(pokemon, reached, region);
  }

  return sum;
}

function listOffers(region: string, journey: Journey, items: ReadonlyMap<string, number>): OfferedCandy[] {
  const badges: number = countBadges(region, journey);

  return LEVELING_RULES.expCandies.map((candy: ExpCandy) => ({
    key: candy.key,
    xp: getCandyXp(candy.xp, region),
    owned: items.get(candy.key) ?? 0,
    price: badges >= candy.badges ? candy.price : undefined,
  }));
}
