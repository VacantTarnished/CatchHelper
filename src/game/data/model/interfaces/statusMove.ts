import type { SideEffect } from "./sideEffect";

/** A move that deals no damage and only gives its target a condition. */
export interface StatusMove extends SideEffect {
  key: string;
  /** Position in the type chart. */
  type: number;
}
