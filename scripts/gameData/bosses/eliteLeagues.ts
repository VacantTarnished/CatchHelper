import type { AnyNode, ObjectExpression } from "acorn";
import type { EliteLeague } from "../../../src/game/data/bosses/model/interfaces/eliteLeague.ts";
import type { LeagueTrainer } from "../../../src/game/data/bosses/model/interfaces/leagueTrainer.ts";
import { toFields, toList, toNumber } from "../gameCode/checkedConversions.ts";
import { hasProperty } from "../gameCode/codeSearch.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import { findChapters, readRegionOfChapter, readStepsOfChapter } from "../story/storyChapters.ts";

const TRAINER_STEP: string = "gym";
const REST_STEP: string = "heal";
const USUAL_POWER: number = 1;
const USED_PROPERTIES: readonly string[] = ["kind", "power", "team", "atNight", "double", "byStarter"];

/** Every chapter of the game's story that belongs to a league is one of its trainers. */
export function readEliteLeagues(game: AnyNode): EliteLeague[] {
  const trainers: Map<string, LeagueTrainer[]> = new Map();

  for (const chapter of findChapters(game).filter((node: ObjectExpression) => hasProperty(node, "league"))) {
    const region: string = readRegionOfChapter(chapter);
    const trainersBefore: LeagueTrainer[] = trainers.get(region) ?? [];
    trainers.set(region, [...trainersBefore, readTrainer(chapter, region)]);
  }

  if (trainers.size === 0) {
    throw new Error("The game's story has no league.");
  }

  return [...trainers].map(([region, trainersOfRegion]: [string, LeagueTrainer[]]) => ({
    region,
    trainers: trainersOfRegion,
  }));
}

/** The game lets the team rest before every trainer, and each of them always has the same Pokémon. */
function readTrainer(chapter: ObjectExpression, region: string): LeagueTrainer {
  const steps: Fields[] = readStepsOfChapter(chapter, USED_PROPERTIES);
  const fight: Fields | undefined = steps.find(({ kind }: Fields) => kind === TRAINER_STEP);

  if (fight === undefined || !steps.some(({ kind }: Fields) => kind === REST_STEP)) {
    throw new Error(`A chapter of the league in ${region} has no trainer, or no rest before the trainer.`);
  }

  if (fight["double"] !== undefined || fight["byStarter"] !== undefined) {
    throw new Error(`A trainer of the league in ${region} fights in a way that none did before.`);
  }

  const atNight: Fields = toFields(fight["atNight"] ?? {}, `what a trainer in ${region} changes at night`);
  const usualTeam: number[] = readTeam(fight["team"], region);

  return {
    power: toNumber(fight["power"] ?? USUAL_POWER, `the power of a trainer in ${region}`),
    teams: atNight["team"] === undefined ? [usualTeam] : [usualTeam, readTeam(atNight["team"], region)],
  };
}

/** Next to each Pokémon stands its level in the story. In the Elite League all have the highest one. */
function readTeam(team: GameValue, region: string): number[] {
  return toList(team, `the team of a trainer in ${region}`).map((member: GameValue) =>
    toNumber(toList(member, "a Pokémon of a trainer")[0], "the id of a Pokémon of a trainer"),
  );
}
