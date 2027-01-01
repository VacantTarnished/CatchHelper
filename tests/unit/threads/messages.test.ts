import { describe, expect, it } from "vitest";
import type { FightOrder } from "../../../src/bossFights/model/interfaces/fightOrder";
import type { FightOutcome } from "../../../src/bossFights/model/interfaces/fightOutcome";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { SentWork } from "../../../src/threads/messages/model/interfaces/sentWork";
import { packOutcomes, unpackOutcomes } from "../../../src/threads/messages/sentOutcomes";
import { WorkPacker } from "../../../src/threads/messages/workPacker";
import { WorkUnpacker } from "../../../src/threads/messages/workUnpacker";
import { createTeamMember } from "../../../src/fights/fighters";
import type { BossSetup } from "../../../src/bossFights/model/interfaces/bossSetup";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { createBossTask } from "../madeUp/bossTask";
import { createChangingBossTask } from "../madeUp/changingBoss";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PAGE_FIGHTS } from "../madeUp/patientPortions";
import { WHITE_KYUREM } from "../madeUp/pokemonIds";
import { createStrongTeam } from "../madeUp/strongPokemon";

const TEAM: readonly OwnedPokemon[] = createStrongTeam();
const ORDER: FightOrder = { setup: createChangingBossTask(TEAM), team: TEAM, seed: 2, from: 3, to: 20 };

const WEAK_HELPER: OwnedPokemon = createOwnedPokemon(WHITE_KYUREM, { level: 60 });

/** What arrives on the other side. */
function send<Message>(message: Message): Message {
  return structuredClone(message);
}

describe("messages to a worker", () => {
  it("lead to the same fights there", async () => {
    const zone: BossTask = createBossTask();
    const helped: BossSetup = { ...zone, companions: [createTeamMember(WEAK_HELPER, zone.kind)] };
    const orders: FightOrder[] = [
      ORDER,
      { ...ORDER, setup: zone, team: TEAM.slice(1) },
      { ...ORDER, setup: helped, team: TEAM.slice(1) },
    ];

    const outcomes: FightOutcome[][] = await PAGE_FIGHTS.run(orders);

    expect(outcomes[2]).not.toEqual(outcomes[1]);
    expect(await PAGE_FIGHTS.run(new WorkUnpacker().unpack(send(new WorkPacker().pack(orders))))).toEqual(outcomes);
  });

  it("bring every boss and every Pokémon only once, and nothing that tells which ones of the save they are", () => {
    const packer: WorkPacker = new WorkPacker();
    const first: SentWork = packer.pack([ORDER]);
    const second: SentWork = packer.pack([{ ...ORDER, team: TEAM.toReversed() }]);

    expect(first.newSetups).toHaveLength(1);
    expect(first.newSetups[0]).not.toHaveProperty("pokemon");
    expect(first.newPokemon).toHaveLength(TEAM.length);
    expect(second).toMatchObject({ newSetups: [], newPokemon: [] });
    expect(second.orders[0]?.team).toEqual(first.orders[0]?.team.toReversed());

    for (const { uid } of TEAM) {
      expect(JSON.stringify(first)).not.toContain(uid);
    }
  });

  const work: SentWork = new WorkPacker().pack([ORDER]);
  const [order]: SentWork["orders"] = work.orders;
  const [pokemon]: SentWork["newPokemon"] = work.newPokemon;

  it.each<[string, unknown]>([
    ["nothing", undefined],
    ["a text", "fight"],
    ["no lists", {}],
    ["a boss that is none", { ...work, newSetups: [{ kind: "zone" }] }],
    ["an unknown Pokémon", { ...work, newPokemon: [{ ...pokemon, speciesId: 999_999 }] }],
    ["a level that is no number", { ...work, newPokemon: [{ ...pokemon, level: "100" }] }],
    ["a place that doesn't exist", { ...work, orders: [{ ...order, team: [77] }] }],
    ["a boss that was never sent", { ...work, orders: [{ ...order, setup: 1 }] }],
    ["a team that is too large", { ...work, orders: [{ ...order, team: Array(60).fill(0) }] }],
    ["endless fights", { ...work, orders: [{ ...order, to: Infinity }] }],
    ["fights that end before they begin", { ...work, orders: [{ ...order, from: 7, to: 3 }] }],
    ["more fights than we ever send at once", { ...work, orders: [order, { ...order, from: 0, to: 990 }] }],
    ["far too many fights", { ...work, orders: [{ ...order, to: 1e12 }] }],
  ])("are refused when they hold %s", (_: string, message: unknown) => {
    expect(() => new WorkUnpacker().unpack(message)).toThrow();
  });
});

describe("messages from a worker", () => {
  it("bring the outcomes as they were", async () => {
    const outcomes: FightOutcome[] = (await PAGE_FIGHTS.run([ORDER])).flat();

    expect(unpackOutcomes(send(packOutcomes(outcomes)), outcomes.length)).toEqual(outcomes);
  });

  it("are refused when they are about other fights than it was asked for", () => {
    expect(() => unpackOutcomes(new Float64Array(9), 2)).toThrow();
  });
});
