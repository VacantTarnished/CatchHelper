import { EstimateKind } from "../../estimates/model/enums/estimateKind";
import type { ReachedStrength } from "../../estimates/model/interfaces/reachedStrength";
import type { WinEstimate } from "../../estimates/model/interfaces/winEstimate";
import { toPercent } from "../../estimates/percent";
import type { TeamEstimate } from "../../estimates/model/types/teamEstimate";
import { roundToShownSeconds } from "../../fights/waitingTimes";
import type { Language } from "../../game/data/model/types/language";
import { getCardLevelText, getFloorText, getRankText } from "../../game/data/names";
import { toRangeText } from "../../ui/floorRange";
import { toRankNumeral } from "../../ui/rankNumeral";
import {
  ABOUT_MINUTES,
  ABOUT_PERCENT,
  ABOUT_SECONDS,
  ABOUT_STRENGTH,
  LESS_THAN_PERCENT,
  MORE_THAN_PERCENT,
  SUCCESS_LINE,
} from "../../ui/texts";

const LOWEST_PERCENT: number = 1;
const HIGHEST_PERCENT: number = 99;
const SECONDS_PER_MINUTE: number = 60;
const DIGITS_OF_SECONDS: number = 2;
const SEPARATOR: string = " · ";

/** Such as "Success: ~92% · ~1:40 min", "Floor 60–68" or "~ Rank V". */
export function toEstimateText(estimate: TeamEstimate, language: Language): string {
  switch (estimate.kind) {
    case EstimateKind.Wins:
      return toSuccessText(estimate, language);
    case EstimateKind.Falls:
      return getFloorText(toRangeText(estimate), language);
    case EstimateKind.Strength:
      return toStrengthText(estimate, language);
  }
}

/** The game names the rank as soon as there is one, because the level stays the same from then on. */
function toStrengthText({ level, rank }: ReachedStrength, language: Language): string {
  const strength: string =
    rank > 0 ? getRankText(toRankNumeral(rank), language) : getCardLevelText(String(level), language);

  return ABOUT_STRENGTH[language].replace("{strength}", strength);
}

/** No time for a team that hardly ever wins, because nobody could tell whether it is that of a win or of the usual defeat. */
function toSuccessText({ chance, seconds }: WinEstimate, language: Language): string {
  const percent: number = toPercent(chance);
  const success: string = SUCCESS_LINE[language].replace("{chance}", toChanceText(percent, language));

  if (percent < LOWEST_PERCENT || seconds === undefined) {
    return success;
  }

  return success + SEPARATOR + toTimeText(seconds, language);
}

/** Never 0 or 100 percent, because no number of tries can tell that. */
function toChanceText(percent: number, language: Language): string {
  if (percent > HIGHEST_PERCENT) {
    return MORE_THAN_PERCENT[language].replace("{percent}", String(HIGHEST_PERCENT));
  }

  if (percent < LOWEST_PERCENT) {
    return LESS_THAN_PERCENT[language].replace("{percent}", String(LOWEST_PERCENT));
  }

  return ABOUT_PERCENT[language].replace("{percent}", String(percent));
}

function toTimeText(seconds: number, language: Language): string {
  const rounded: number = roundToShownSeconds(seconds);

  if (rounded < SECONDS_PER_MINUTE) {
    return ABOUT_SECONDS[language].replace("{seconds}", String(rounded));
  }

  return ABOUT_MINUTES[language]
    .replace("{minutes}", String(Math.floor(rounded / SECONDS_PER_MINUTE)))
    .replace("{seconds}", String(rounded % SECONDS_PER_MINUTE).padStart(DIGITS_OF_SECONDS, "0"));
}
