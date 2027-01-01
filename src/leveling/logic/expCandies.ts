import type { CandyChoice } from "../model/interfaces/candyChoice";
import type { CandyCount } from "../model/interfaces/candyCount";
import type { CountedCandy } from "./model/interfaces/countedCandy";
import type { OfferedCandy } from "./model/interfaces/offeredCandy";

/** More small candies than these are worth less to the player than a short list. */
const MOST_SMALL_CANDIES: number = 5;
/** So much of the largest candy has to be saved before the player should take another kind for it. */
const WORTHWHILE_SHARE: number = 0.05;

/**
 * Chooses the Exp. Candies for so much XP, in as few kinds as possible. What the player owns is used before anything is bought, but
 * of the kinds that are smaller than the bought one only the next, and only when that saves one: a hundred small candies are worth less
 * than a single large one. Nothing when even the shop has none.
 */
export function chooseExpCandies(neededXp: number, offered: readonly OfferedCandy[]): CandyChoice | undefined {
  const largestFirst: OfferedCandy[] = offered.toSorted((one: OfferedCandy, other: OfferedCandy) => other.xp - one.xp);
  const missingXp: number = neededXp - sumXp(takeAll(largestFirst));

  if (missingXp <= 0) {
    return toChoice(useOwned(neededXp, largestFirst));
  }

  const cheapest: OfferedCandy | undefined = findCheapest(missingXp, largestFirst);

  if (cheapest === undefined) {
    return undefined;
  }

  const nextSmaller: number = largestFirst.indexOf(cheapest) + 1;
  const used: CountedCandy[] = takeAll(largestFirst.slice(0, nextSmaller + 1));
  const bought: CountedCandy = countFor(neededXp - sumXp(used), cheapest);

  return toChoice(dropNeedless(neededXp - getXp(bought), used), bought);
}

function takeAll(candies: readonly OfferedCandy[]): CountedCandy[] {
  return candies.map((candy: OfferedCandy) => ({ candy, count: candy.owned }));
}

/** For a player who owns enough: as many of the largest ones as fit in, then of the next, until a single kind can give the rest. */
function useOwned(neededXp: number, largestFirst: readonly OfferedCandy[]): CountedCandy[] {
  const used: CountedCandy[] = largestFirst.map((candy: OfferedCandy) => ({ candy, count: 0 }));
  let missingXp: number = neededXp;

  for (const current of used) {
    const { candy }: CountedCandy = current;
    current.count = Math.min(candy.owned, Math.floor(missingXp / candy.xp));
    missingXp -= current.count * candy.xp;
    const last: CountedCandy | undefined = missingXp < candy.xp ? findForRest(missingXp, used) : undefined;

    if (last !== undefined) {
      last.count += countFor(missingXp, last.candy).count;
      break;
    }
  }

  return used;
}

/**
 * The largest kind of which a few give the rest, or a smaller one that leaves clearly less over: four XL are one Big. After an XL the rest can
 * be so small that a few M do, and the player goes over to those.
 * Without the limit they would then go over to S in the same way, to save less than a single M.
 */
function findForRest(missingXp: number, largestFirst: readonly CountedCandy[]): CountedCandy | undefined {
  const worthwhileXp: number = WORTHWHILE_SHARE * Math.max(...largestFirst.map(({ candy }: CountedCandy) => candy.xp));
  let best: CountedCandy | undefined;

  for (const current of largestFirst) {
    const { candy, count }: CountedCandy = current;
    const needed: CountedCandy = countFor(missingXp, candy);

    if (needed.count > Math.min(MOST_SMALL_CANDIES, candy.owned - count)) {
      continue;
    }

    if (best === undefined || getXp(countFor(missingXp, best.candy)) - getXp(needed) >= worthwhileXp) {
      best = current;
    }
  }

  return best;
}

function countFor(xp: number, candy: OfferedCandy): CountedCandy {
  return { candy, count: Math.ceil(xp / candy.xp) };
}

/** Takes away what is too much, the smallest first. */
function dropNeedless(neededXp: number, largestFirst: readonly CountedCandy[]): CountedCandy[] {
  const kept: CountedCandy[] = [];
  let spareXp: number = sumXp(largestFirst) - neededXp;

  for (const { candy, count } of largestFirst.toReversed()) {
    const dropped: number = Math.min(count, Math.floor(Math.max(0, spareXp) / candy.xp));
    spareXp -= dropped * candy.xp;
    kept.unshift({ candy, count: count - dropped });
  }

  return kept;
}

/** The kind of which the missing ones cost the least together, and the larger one of two that cost the same. */
function findCheapest(missingXp: number, largestFirst: readonly OfferedCandy[]): OfferedCandy | undefined {
  const [cheapest]: CountedCandy[] = largestFirst
    .filter(({ price }: OfferedCandy) => price !== undefined)
    .map((candy: OfferedCandy) => countFor(missingXp, candy))
    .sort((one: CountedCandy, other: CountedCandy) => getPrice(one) - getPrice(other));

  return cheapest?.candy;
}

function getPrice({ candy: { price = 0 }, count }: CountedCandy): number {
  return price * count;
}

function sumXp(candies: readonly CountedCandy[]): number {
  return candies.reduce((sum: number, counted: CountedCandy) => sum + getXp(counted), 0);
}

function getXp({ candy, count }: CountedCandy): number {
  return candy.xp * count;
}

function toChoice(ownedLargestFirst: readonly CountedCandy[], bought?: CountedCandy): CandyChoice {
  const candies: CandyCount[] = ownedLargestFirst.map(({ candy, count }: CountedCandy) => ({
    key: candy.key,
    count: candy === bought?.candy ? count + bought.count : count,
  }));

  return {
    candies: candies.filter(({ count }: CandyCount) => count > 0),
    missing: bought && { key: bought.candy.key, count: bought.count, price: getPrice(bought) },
  };
}
