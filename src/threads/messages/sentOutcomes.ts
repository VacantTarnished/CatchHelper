import type { FightOutcome } from "../../bossFights/model/interfaces/fightOutcome";
import type { FightNumbers } from "./model/types/fightNumbers";

const NUMBERS_PER_FIGHT: FightNumbers["length"] = 5;

/** All in one list of numbers, which a worker hands over without a copy. */
export function packOutcomes(outcomes: readonly FightOutcome[]): Float64Array<ArrayBuffer> {
  const numbers: Float64Array<ArrayBuffer> = new Float64Array(outcomes.length * NUMBERS_PER_FIGHT);

  for (const [place, { won, teamHealth, bossHealth, time }] of outcomes.entries()) {
    const ofFight: FightNumbers = [Number(won), teamHealth, bossHealth, time.paced, time.fixed];
    numbers.set(ofFight, place * NUMBERS_PER_FIGHT);
  }

  return numbers;
}

export function unpackOutcomes(sent: Float64Array, count: number): FightOutcome[] {
  // The list belongs to the game's page in Firefox, which lets a script of an extension copy it, but not read single numbers.
  const numbers: Float64Array = new Float64Array(sent);

  if (numbers.length !== count * NUMBERS_PER_FIGHT) {
    throw new Error("A worker sent the outcomes of more or fewer fights than it was asked for.");
  }

  return Array.from({ length: count }, (_: unknown, place: number) => {
    const start: number = place * NUMBERS_PER_FIGHT;
    // All five are there, by the length above.
    const [won, teamHealth, bossHealth, paced, fixed]: FightNumbers = [
      ...numbers.subarray(start, start + NUMBERS_PER_FIGHT),
    ] as FightNumbers;

    return { won: won === 1, teamHealth, bossHealth, time: { paced, fixed } };
  });
}
