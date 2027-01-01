import type { RowContent } from "./rowContent";
import type { RowTask } from "./rowTask";

/** What is known about a fight, from the moment on in which its team was found. */
export interface WorkedOutRow {
  task: RowTask;
  content: RowContent;
}
