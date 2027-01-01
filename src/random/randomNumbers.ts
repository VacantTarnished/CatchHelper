const NUMBERS_IN_32_BITS: number = 2 ** 32;
/** After so many draws nothing of the seed is left to be seen, and neighboring seeds have nothing in common. */
const DRAWS_TO_MIX_THE_SEED: number = 12;

/**
 * Random numbers of our own (the generator is Doty-Humphrey's sfc32, a small one that passes the usual tests for such
 * generators). The same seed always gives the same ones, so an estimate stays the same as long as nothing it depends on has
 * changed. They have nothing to do with the draws of the game.
 */
export class RandomNumbers {
  /** Three numbers that are mixed and one that counts. In a list, because browsers work much faster with 32 bits there than in a field. */
  private readonly state: Int32Array = Int32Array.of(0, 0, 0, 0);

  constructor(seed: number) {
    this.startAnew(seed);
  }

  /** From now on they are those of this seed, a whole number. */
  startAnew(seed: number): void {
    this.state.set([seed, 0, 0, 1]);

    for (let draw: number = 0; draw < DRAWS_TO_MIX_THE_SEED; draw++) {
      this.drawNumber();
    }
  }

  /** From 0 up to, but not including, 1. */
  drawNumber(): number {
    const { state }: RandomNumbers = this;
    const first: number = state[0] ?? 0;
    const second: number = state[1] ?? 0;
    const third: number = state[2] ?? 0;
    const counter: number = state[3] ?? 0;
    const drawn: number = (first + second + counter) | 0;

    state[0] = second ^ (second >>> 9);
    state[1] = third + (third << 3);
    state[2] = ((third << 21) | (third >>> 11)) + drawn;
    state[3] = counter + 1;

    return (drawn >>> 0) / NUMBERS_IN_32_BITS;
  }

  /** Each as likely as any other: from 0 up to, but not including, `count`. Such as a place in a list of that length. */
  drawWholeNumberBelow(count: number): number {
    return Math.floor(this.drawNumber() * count);
  }

  /** One of the two whole numbers around this one, the nearer one more often, so that the mean of many is this one. */
  drawWholeNumberNear(mean: number): number {
    const lower: number = Math.floor(mean);
    const chanceOfHigher: number = mean - lower;

    return chanceOfHigher > 0 && this.drawNumber() < chanceOfHigher ? lower + 1 : lower;
  }
}
