import type { AnyNode } from "acorn";
import { toList, toNumber, toNumbers } from "../gameCode/checkedConversions.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import type { PairKeptApart } from "./model/types/pairKeptApart.ts";

/** Pairs of Pokémon that the game never lets into one team, such as Reshiram and the Kyurem that is fused with it. */
export function readPairsKeptApart(game: AnyNode): PairKeptApart[] {
  const rules: GameValue[] = toList(createSettingReader(game)("TEAM_APART"), "the pairs kept apart");

  return rules.flatMap((rule: GameValue) => {
    const [id, others]: GameValue[] = toList(rule, "a pair kept apart");

    return toNumbers(others, "the Pokémon that one is kept apart from").map((other: number): PairKeptApart => [
      toNumber(id, "a Pokémon kept apart"),
      other,
    ]);
  });
}
