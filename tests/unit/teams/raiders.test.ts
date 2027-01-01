import { describe, expect, it } from "vitest";
import { createEliteFight, createZoneFight } from "../../../src/fights/fightKinds";
import { createOpponent } from "../../../src/fights/fighters";
import type { FightKind } from "../../../src/fights/model/interfaces/fightKind";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Raider } from "../../../src/teams/logic/model/interfaces/raider";
import { chooseRaiders } from "../../../src/teams/logic/raiders";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PATIENT } from "../madeUp/patientPortions";
import { GARCHOMP, MAGIKARP, METAGROSS, SNORLAX, VENUSAUR } from "../madeUp/pokemonIds";

const ELITE: FightKind = createEliteFight({ tier: 1, hitPoints: 3, power: 0.7 });

async function choose(
  pokemon: readonly OwnedPokemon[],
  mostAttackers: number,
  mostSupporters: number,
  kind: FightKind = ELITE,
): Promise<number[]> {
  const raiders: Raider[] = await chooseRaiders(
    { pokemon, opponents: [createOpponent({ id: SNORLAX, level: 100 }, kind)], kind },
    { mostAttackers, mostSupporters },
    PATIENT,
  );

  return raiders.map(({ pokemon: { species } }: Raider) => species.id);
}

describe("chooseRaiders", () => {
  it("keeps the best at first sight, the best first", async () => {
    const pokemon: OwnedPokemon[] = [MAGIKARP, GARCHOMP].map((id: number) => createOwnedPokemon(id));

    expect(await choose(pokemon, 2, 0)).toEqual([GARCHOMP, MAGIKARP]);
    expect(await choose(pokemon, 1, 0)).toEqual([GARCHOMP]);
  });

  it("counts against a strong one what it adds to a boss that grows with the team", async () => {
    const highRank: OwnedPokemon = createOwnedPokemon(METAGROSS, { rank: 5 });
    // A shiny makes no boss stronger, whatever its rank.
    const shiny: OwnedPokemon = createOwnedPokemon(GARCHOMP, { rank: 5, shiny: true });
    const zone: FightKind = createZoneFight({});

    expect(await choose([highRank, shiny], 1, 0)).toEqual([METAGROSS]);
    expect(await choose([highRank, shiny], 1, 0, zone)).toEqual([GARCHOMP]);
  });

  it("has places of their own for those who can put the opponent to sleep, however weak they look", async () => {
    const sleepGiver: OwnedPokemon = createOwnedPokemon(VENUSAUR, { level: 50 });
    const pokemon: OwnedPokemon[] = [createOwnedPokemon(GARCHOMP), createOwnedPokemon(METAGROSS), sleepGiver];

    expect(await choose(pokemon, 1, 1)).toHaveLength(2);
    expect(await choose(pokemon, 1, 1)).toContain(VENUSAUR);
    expect(await choose(pokemon, 3, 0)).not.toContain(VENUSAUR);
  });

  it("looks at three copies of the same Pokémon at most", async () => {
    const copies: OwnedPokemon[] = Array.from({ length: 5 }, () => createOwnedPokemon(GARCHOMP));

    expect(await choose([...copies, createOwnedPokemon(MAGIKARP)], 10, 0)).toEqual([
      ...[GARCHOMP, GARCHOMP, GARCHOMP],
      MAGIKARP,
    ]);
  });
});
