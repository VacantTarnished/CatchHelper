import type { Opponent } from "../../../fights/model/interfaces/opponent";
import { RULES } from "../../../game/data/gameData";
import type { Theme } from "../../../game/data/model/interfaces/theme";
import { getEntryAt } from "../../../lists/entryAt";
import { getGuardRank, getOpponentGrowth, getOpponentLevel } from "./floorRules";
import { OpponentGroup } from "./opponentGroup";

/**
 * So many floors in a row share their wild Pokémon, as strong as on the floor in the middle. A new opponent takes far longer to
 * work out than to fight, and below floor 100 and beyond floor 350 every floor would have others.
 */
const FLOORS_WITH_SAME_OPPONENTS: number = 5;

/** Who can come on each floor of a theme. Floors with equally strong opponents share them. */
export class FloorOpponents {
  private readonly wildGroups: Map<string, OpponentGroup> = new Map();
  private readonly guardGroups: Map<string, OpponentGroup> = new Map();
  /** For each floor its groups by their rank, because putting a key together for every fight would take too long. */
  private readonly wildByFloor: (readonly OpponentGroup[] | undefined)[] = [];

  constructor(private readonly theme: Theme) {}

  getWild(floor: number, rank: number): OpponentGroup {
    let byRank: readonly OpponentGroup[] | undefined = this.wildByFloor[floor];

    if (byRank === undefined) {
      byRank = this.getWildByRank(getMiddleFloor(floor));
      this.wildByFloor[floor] = byRank;
    }

    return getEntryAt(byRank, rank);
  }

  private getWildByRank(floor: number): OpponentGroup[] {
    const level: number = getOpponentLevel(floor);
    const statFactor: number = getOpponentGrowth(floor);

    return Array.from({ length: RULES.maxRank + 1 }, (_: unknown, rank: number) =>
      getGroup(this.wildGroups, this.theme.opponents, { level, rank, statFactor }),
    );
  }

  getGuards(floor: number): OpponentGroup {
    return getGroup(this.guardGroups, this.theme.guards, {
      level: getOpponentLevel(floor),
      rank: getGuardRank(floor),
      statFactor: getOpponentGrowth(floor) * RULES.guardFactor,
    });
  }
}

function getMiddleFloor(floor: number): number {
  const lastWithSame: number = Math.ceil(floor / FLOORS_WITH_SAME_OPPONENTS) * FLOORS_WITH_SAME_OPPONENTS;

  return lastWithSame - Math.floor(FLOORS_WITH_SAME_OPPONENTS / 2);
}

function getGroup(
  groups: Map<string, OpponentGroup>,
  ids: readonly number[],
  strength: Omit<Opponent, "id">,
): OpponentGroup {
  const key: string = JSON.stringify(strength);
  const group: OpponentGroup = groups.get(key) ?? new OpponentGroup(ids, strength);
  groups.set(key, group);

  return group;
}
