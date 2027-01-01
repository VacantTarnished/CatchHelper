import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { Portions } from "../../pacing/portions";
import { isStatusGiver } from "../../switches/statusGivers";
import type { ChallengeTask } from "../model/interfaces/challengeTask";
import type { Raider } from "./model/interfaces/raider";
import type { RaidTeam } from "./model/types/raidTeam";
import { toPokemon, toRaider } from "./raiders";

/**
 * Those who give the boss nothing but conditions as they are, and aren't among the raiders.
 * They deal no damage, so at first sight they look worse than they can be.
 */
export async function findGiversBeside(
  raiders: RaidTeam,
  { pokemon, opponents, kind }: Pick<ChallengeTask, "pokemon" | "opponents" | "kind">,
  portions: Portions,
): Promise<Raider[]> {
  const chosen: Set<OwnedPokemon> = new Set(toPokemon(raiders));
  const others: OwnedPokemon[] = pokemon.filter((entry: OwnedPokemon) => !chosen.has(entry));
  const giving: boolean[] = await portions.map(others, (entry: OwnedPokemon) => isStatusGiver(entry, opponents, kind));

  return others
    .filter((_: OwnedPokemon, place: number) => giving[place])
    .map((giver: OwnedPokemon) => toRaider(giver, kind));
}
