import type { Language } from "../../game/data/model/types/language";
import { getLevelText, getRankText } from "../../game/data/names";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import { NO_RANK } from "../../game/stats/ranks";
import type { Improvement } from "../../improvements/model/interfaces/improvement";
import { toRankNumeral } from "../../ui/rankNumeral";
import { SEPARATOR } from "../../ui/texts";

/** What an improvement takes, such as "Lv. 80 → Lv. 100, Rank V" or "Rank III → Rank V". Only what changes is in it. */
export function toChangeText({ pokemon, level, rank }: Improvement, language: Language): string {
  const { shownLevel, rank: ownRank }: OwnedPokemon = pokemon;
  const from: string[] = [];
  const to: string[] = [];

  if (level > shownLevel) {
    from.push(getLevelText(shownLevel, language));
    to.push(getLevelText(level, language));
  }

  if (rank > ownRank) {
    from.push(...toRankTexts(ownRank, language));
    to.push(...toRankTexts(rank, language));
  }

  // The game shows nothing for having no rank, so the way to the first one starts at the level.
  if (from.length === 0) {
    from.push(getLevelText(shownLevel, language));
  }

  return `${from.join(SEPARATOR[language])} → ${to.join(SEPARATOR[language])}`;
}

function toRankTexts(rank: number, language: Language): string[] {
  return rank === NO_RANK ? [] : [getRankText(toRankNumeral(rank), language)];
}
