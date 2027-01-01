import { TEAM_SIZE } from "../../../testPage/saves/madeUpSaves";

/**
 * The most full teams of three that there can be, found by trying every way and by nothing that the extension uses, so that its
 * own search can be compared with it.
 */
export function countFullTeams<Entry>(
  entries: readonly Entry[],
  limit: number,
  canBeTogether: (one: Entry, other: Entry) => boolean,
): number {
  for (let count: number = limit; count > 0; count--) {
    const emptyTeams: Entry[][] = Array.from({ length: count }, (): Entry[] => []);

    if (canFill(emptyTeams, entries, canBeTogether)) {
      return count;
    }
  }

  return 0;
}

/** It calls itself for the rest of the entries, once for every team that the first one could join, and is slow on purpose. */
function canFill<Entry>(
  teams: readonly Entry[][],
  entries: readonly Entry[],
  canBeTogether: (one: Entry, other: Entry) => boolean,
): boolean {
  const freePlaces: number = teams.reduce((sum: number, team: Entry[]) => sum + TEAM_SIZE - team.length, 0);
  const [first, ...rest]: readonly Entry[] = entries;

  if (first === undefined || entries.length < freePlaces) {
    return freePlaces === 0;
  }

  return (
    teams.some((team: Entry[], index: number) => {
      // Empty teams are all the same, so the first of them stands for all.
      const triedBefore: boolean = team.length === 0 && teams.findIndex(({ length }: Entry[]) => length === 0) < index;
      const allowed: boolean =
        !triedBefore && team.length < TEAM_SIZE && team.every((member: Entry) => canBeTogether(member, first));

      return allowed && canFill(teams.with(index, [...team, first]), rest, canBeTogether);
    }) || canFill(teams, rest, canBeTogether)
  );
}
