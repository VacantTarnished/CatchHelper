import type { Settings } from "./model/interfaces/settings";
import { isPercentage } from "./percentage";

export const DEFAULT_SETTINGS: Settings = { fastestTeam: true, highestLootLossPercent: 5 };

/** What was stored can be missing, or of another version of the extension. Whatever isn't understood is as if nobody had chosen it. */
export function toSettings({ fastestTeam, highestLootLossPercent }: Readonly<Record<string, unknown>>): Settings {
  const settings: Settings = { ...DEFAULT_SETTINGS };

  if (typeof fastestTeam === "boolean") {
    settings.fastestTeam = fastestTeam;
  }

  if (isPercentage(highestLootLossPercent)) {
    settings.highestLootLossPercent = highestLootLossPercent;
  }

  return settings;
}
