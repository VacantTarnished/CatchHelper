import { describe, expect, it, vi } from "vitest";
import type { FightOrder } from "../../../src/bossFights/model/interfaces/fightOrder";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { switchAllOn } from "../../../src/switches/switchedMoves";
import { RememberedFights } from "../../../src/teams/logic/rememberedFights";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { PAGE_FIGHTS } from "../madeUp/patientPortions";
import { TYRANITAR } from "../madeUp/pokemonIds";
import { createSwitchedPokemon, createSwitchedTask, FOUL_PLAY } from "../madeUp/switchedFight";

const OWNED: readonly OwnedPokemon[] = createSwitchedPokemon({ [TYRANITAR]: [FOUL_PLAY] });
const SETUP: BossTask = createSwitchedTask(OWNED);

function createOrder(changes: Partial<FightOrder> = {}): FightOrder {
  return { setup: SETUP, team: OWNED.slice(0, 6), seed: 1, from: 0, to: 20, ...changes };
}

describe("RememberedFights", () => {
  it("has the same outcomes as without it, whatever was asked for before and together", async () => {
    const fights: RememberedFights = new RememberedFights(PAGE_FIGHTS);
    const rounds: FightOrder[][] = [
      [createOrder(), createOrder({ to: 30 }), createOrder({ seed: 2 })],
      [createOrder({ from: 10, to: 50 }), createOrder({ team: OWNED.slice(0, 6).map(switchAllOn) })],
      [createOrder({ from: 40, to: 60 }), createOrder({ team: OWNED.slice(0, 6).toReversed() })],
    ];

    for (const orders of rounds) {
      expect(await fights.run(orders)).toEqual(await PAGE_FIGHTS.run(orders));
    }
  });

  it("lets only those fight that nobody has asked for yet", async () => {
    const run: ReturnType<typeof vi.fn<typeof PAGE_FIGHTS.run>> = vi.fn((orders: readonly FightOrder[]) =>
      PAGE_FIGHTS.run(orders),
    );
    const fights: RememberedFights = new RememberedFights({ prepare: () => undefined, run });
    await fights.run([createOrder()]);
    await fights.run([createOrder({ to: 50 })]);
    await fights.run([createOrder({ from: 10, to: 40 })]);

    expect(
      run.mock.calls.map(([orders]: [readonly FightOrder[]]) => orders.map(({ from, to }: FightOrder) => [from, to])),
    ).toEqual([[[0, 20]], [[20, 50]], []]);
  });
});
