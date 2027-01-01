import { getEntryAt } from "../../lists/entryAt";
import type { NewcomerTeam } from "../../teams/model/interfaces/newcomerTeam";
import { calculateGain, calculatePossibleGain, isMoreThanLuck } from "./gains";
import { USUAL_FIGHTS } from "./looks";
import type { Measurements } from "./measurements";
import type { ComparedNewcomer } from "./model/interfaces/comparedNewcomer";
import type { Look } from "./model/interfaces/look";
import type { MeasuredNewcomer } from "./model/interfaces/measuredNewcomer";
import type { TeamRecord } from "./model/interfaces/teamRecord";

/**
 * The one with whom the team does best, by fights of their own and never by those of the search. Nothing when none of them surely makes it
 * better. Where it is close, they fight more often.
 */
export async function chooseBestNewcomer(
  teams: readonly NewcomerTeam[],
  before: TeamRecord,
  measurements: Measurements,
  rounds: Look["rounds"],
): Promise<MeasuredNewcomer | undefined> {
  let left: readonly NewcomerTeam[] = teams;

  for (const { teams: most, fights } of rounds) {
    await measurements.goOn([before], fights);
    const compared: ComparedNewcomer[] = await compare(left.slice(0, most), fights, before, measurements);

    if (fights >= USUAL_FIGHTS) {
      const best: ComparedNewcomer | undefined = compared.find(({ gain }: ComparedNewcomer) => isMoreThanLuck(gain));

      if (best !== undefined) {
        return best;
      }
    }

    left = compared.filter(({ possibleGain }: ComparedNewcomer) => possibleGain.size > 0);
  }

  return undefined;
}

/** Those who surely win first, then those who still could, each time the most helpful one first. */
async function compare(
  teams: readonly NewcomerTeam[],
  fights: number,
  before: TeamRecord,
  measurements: Measurements,
): Promise<ComparedNewcomer[]> {
  const measured: TeamRecord[] = await measurements.measureAll(
    teams.map(({ members }: NewcomerTeam) => members),
    fights,
  );
  const compared: ComparedNewcomer[] = teams.map(({ newcomer, members }: NewcomerTeam, place: number) => {
    const after: TeamRecord = getEntryAt(measured, place);

    return {
      newcomer,
      members,
      gain: calculateGain(before, after),
      possibleGain: calculatePossibleGain(before, after),
    };
  });

  return compared.sort(
    (one: ComparedNewcomer, other: ComparedNewcomer) =>
      Number(other.gain.size > 0) - Number(one.gain.size > 0) || other.possibleGain.size - one.possibleGain.size,
  );
}
