import type { MoveExceptions } from "../interfaces/moveExceptions.ts";

export type TableUse = Exclude<keyof MoveExceptions, "changedLists"> | "addedMoves";
