import { getIndexOfType } from "../dataFile/pokemonTypes.ts";
import { toFields, toNumber, toText } from "../gameCode/checkedConversions.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import type { SettingReader } from "../gameCode/model/types/settingReader.ts";
import type { Surroundings } from "./model/interfaces/surroundings.ts";

/** What the damage of every type is multiplied with that neither the weather nor the night changes. */
const USUAL_DAMAGE: number = 1;

/** What the damage of each type is multiplied with in a place, as pairs of the type's position and the factor. */
export function readTypeFactors(
  readSetting: SettingReader,
  types: readonly string[],
  { weather, damage, isNight }: Surroundings,
): [number, number][] {
  const factors: Map<number, number> = new Map();
  const causes: GameValue[] = [
    damage ?? readWeatherDamage(readSetting, weather),
    isNight ? readSetting("NIGHT_DAMAGE") : {},
  ];

  for (const [type, factor] of causes.flatMap((cause: GameValue) => Object.entries(toFields(cause, "a weather")))) {
    const position: number = getIndexOfType(types, type);
    factors.set(
      position,
      (factors.get(position) ?? USUAL_DAMAGE) * toNumber(factor, `the damage of ${type} in a weather`),
    );
  }

  return [...factors];
}

/** Some kinds of weather only change which Pokémon appear. */
function readWeatherDamage(readSetting: SettingReader, weather: GameValue): GameValue {
  if (weather === undefined || weather === null) {
    return {};
  }

  const fields: Fields = toFields(
    readSetting("WEATHER", "TYPES", toText(weather, "the weather of a place")),
    "a weather",
  );

  return fields["damage"] ?? {};
}
