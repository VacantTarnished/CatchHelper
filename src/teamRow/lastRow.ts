import type { RowContent } from "./model/interfaces/rowContent";
import type { RowTask } from "./model/interfaces/rowTask";
import type { WorkedOutRow } from "./model/interfaces/workedOutRow";

/**
 * Remembers what was worked out for the last fight, so that a player who closes the popup and opens it again doesn't wait for the same once
 * more. What was finished when the popup was closed counts too.
 *
 * It stays in the memory for as long as the page is open: the few Pokémon that the row names, and a text about all of them. The others aren't
 * in it, because the save is read anew whenever the popup is opened. There is never more than one, and the next team takes its place.
 */
export class LastRow {
  private last?: WorkedOutRow;

  /** Nothing when the fight, the settings or what counts of the save are others than the last time. */
  find({ fight, save, settings }: RowTask): WorkedOutRow | undefined {
    if (this.last === undefined) {
      return undefined;
    }

    const { task }: WorkedOutRow = this.last;
    const same: boolean =
      task.fight.id === fight.id && task.save === save && JSON.stringify(task.settings) === JSON.stringify(settings);

    return same ? this.last : undefined;
  }

  /** A row without a team is no result: it is still searched for, or there was no save that could be read. */
  remember(task: RowTask, content: RowContent | undefined): void {
    if (content !== undefined && content.team.length > 0) {
      this.last = { task, content };
    }
  }

  forget(): void {
    this.last = undefined;
  }
}
