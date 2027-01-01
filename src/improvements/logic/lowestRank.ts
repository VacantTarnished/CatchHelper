import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import { getEntryAt } from "../../lists/entryAt";
import { calculateGain, isMoreThanLuck } from "./gains";
import type { Measurements } from "./measurements";
import { USUAL_FIGHTS } from "./looks";
import type { Gain } from "./model/interfaces/gain";
import type { MeasuredNewcomer } from "./model/interfaces/measuredNewcomer";
import type { TeamRecord } from "./model/interfaces/teamRecord";
import { listLowerRanks } from "./raising";
import { exchangeMember } from "./memberExchange";

/**
 * A rank is enough when it brings this much of what the highest one would.
 * Each rank takes half as much XP again as the one before, and more gems.
 */
const ENOUGH_OF_GAIN: number = 0.75;
/** This only tells the ranks apart, which lie further from each other than so few fights are wrong. */
const FIGHTS_PER_RANK: number = 1000;

/** The newcomer with the lowest rank that brings nearly as much beside the same others. `pokemon` is what it is made from. */
export async function findLowestRank(
  { newcomer, members, gain: highestGain }: MeasuredNewcomer,
  pokemon: OwnedPokemon,
  before: TeamRecord,
  measurements: Measurements,
): Promise<OwnedPokemon> {
  const lowerRanks: OwnedPokemon[] = listLowerRanks(pokemon, newcomer);
  const enoughGain: number = highestGain.size * ENOUGH_OF_GAIN;
  const measureGain: (raised: OwnedPokemon, fights: number) => Promise<Gain> = async (
    raised: OwnedPokemon,
    fights: number,
  ) => calculateGain(before, await measurements.measure(exchangeMember(members, newcomer, raised), fights));
  let lowest: number = 0;
  let enough: number = lowerRanks.length;

  // A higher rank never does worse, so half of those that are left drop out with each look.
  while (lowest < enough) {
    const middle: number = Math.floor((lowest + enough) / 2);

    if ((await measureGain(getEntryAt(lowerRanks, middle), FIGHTS_PER_RANK)).size >= enoughGain) {
      enough = middle;
    } else {
      lowest = middle + 1;
    }
  }

  const lowestEnough: OwnedPokemon | undefined = lowerRanks[enough];

  // Where even the highest rank brings little, a lower one can bring too little to be sure of it.
  return lowestEnough !== undefined && isMoreThanLuck(await measureGain(lowestEnough, USUAL_FIGHTS))
    ? lowestEnough
    : newcomer;
}
