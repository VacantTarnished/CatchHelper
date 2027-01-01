import { describe, expect, it } from "vitest";
import { createTeamMember } from "../../../../src/fights/fighters";
import { UNDERGROUND_FIGHT } from "../../../../src/fights/fightKinds";
import type { Fighter } from "../../../../src/fights/model/interfaces/fighter";
import { MOVES } from "../../../../src/game/data/gameData";
import type { Move } from "../../../../src/game/data/model/interfaces/move";
import type { Species } from "../../../../src/game/data/model/interfaces/species";
import { TYPELESS } from "../../../../src/game/types/typeEffect";
import type { StrongestAttack } from "../../../../src/underground/logic/quickLook/model/interfaces/strongestAttack";
import { getStrongestAttacks } from "../../../../src/underground/logic/quickLook/strongestAttacks";
import { createOwnedPokemon } from "../../madeUp/ownedPokemon";
import { GARCHOMP } from "../../madeUp/pokemonIds";
import type { AttackWithoutStat } from "./model/types/attackWithoutStat";
import type { Learned } from "./model/types/learned";

const FIRE: number = 1;
const WATER: number = 2;

const STRUGGLE_ONLY: AttackWithoutStat[] = [[TYPELESS, true, 50]];

/**
 * The attacks of a made-up fire Pokémon at a level: for each its type, whether it is physical, and its force without the stat.
 */
function getAttacksAt(
  level: number,
  learned: readonly Learned[],
  switchedOff: readonly string[] = [],
): AttackWithoutStat[] {
  const attacks: number[] = learned.flatMap(([learnedAt, key]: Learned) => [learnedAt, getPlaceOf(key)]);
  const species: Species = { id: 1, types: [FIRE], stats: [100, 100, 100, 50, 100, 100], attacks };
  const fighter: Fighter = createTeamMember(
    createOwnedPokemon(GARCHOMP, { level, switchedOffMoves: new Set(switchedOff), species }),
    UNDERGROUND_FIGHT,
  );

  return getStrongestAttacks(fighter).map(({ type, physical, force }: StrongestAttack) => [
    type,
    physical,
    force / (physical ? fighter.stats.attack : fighter.stats.specialAttack),
  ]);
}

function getPlaceOf(key: string): number {
  return MOVES.findIndex((move: Move) => move.key === key);
}

describe("getStrongestAttacks", () => {
  it("gives everyone Struggle, also without an attack of its own", () => {
    expect(getAttacksAt(100, [])).toEqual(STRUGGLE_ONLY);
  });

  it("knows only the attacks that are learned by its level", () => {
    const learned: Learned[] = [
      [1, "fire-punch"],
      [30, "waterfall"],
    ];

    expect(getAttacksAt(29, learned)).toEqual([...STRUGGLE_ONLY, [FIRE, true, 105]]);
    expect(getAttacksAt(30, learned)).toContainEqual([WATER, true, 74]);
  });

  it("takes the strongest attack of each type, once for attack and once for special attack", () => {
    const learned: Learned[] = [
      [1, "ember"],
      [10, "flare-blitz"],
      [20, "fire-punch"],
      [20, "surf"],
    ];

    expect(getAttacksAt(100, learned)).toEqual([
      ...STRUGGLE_ONLY,
      [FIRE, true, 154],
      [FIRE, false, 60],
      [WATER, false, 82],
    ]);
  });
});

describe("getStrongestAttacks, when the player has switched off attacks", () => {
  const learned: readonly Learned[] = [
    [1, "ember"],
    [10, "fire-punch"],
    [30, "flamethrower"],
    [50, "surf"],
  ];

  it("lets the next one of the same type take over", () => {
    expect(getAttacksAt(100, learned, ["flamethrower"])).toEqual([
      ...STRUGGLE_ONLY,
      [FIRE, true, 105],
      [FIRE, false, 60],
      [WATER, false, 82],
    ]);
  });

  it("does without a type that has no other", () => {
    expect(getAttacksAt(100, learned, ["surf"]).map(([type]: AttackWithoutStat) => type)).not.toContain(WATER);
  });

  it("counts all again when none is left at its level", () => {
    expect(getAttacksAt(20, learned, ["ember", "fire-punch"])).toEqual(getAttacksAt(20, learned));
    expect(getAttacksAt(30, learned, ["ember", "fire-punch"])).toEqual([...STRUGGLE_ONLY, [FIRE, false, 123]]);
  });

  it("ignores moves that it doesn't know or never learns", () => {
    expect(getAttacksAt(100, learned, ["brand-new", "tackle"])).toEqual(getAttacksAt(100, learned));
  });

  it("gives it nothing for a move that the game never lets it use, but takes that one for an attack that is left", () => {
    expect(
      getAttacksAt(
        100,
        [
          [1, "ember"],
          [5, "explosion"],
        ],
        ["ember"],
      ),
    ).toEqual(STRUGGLE_ONLY);
  });
});
