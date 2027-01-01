import type { SavedExpedition } from "./savedExpedition.ts";

export interface SavedUnderground {
  day: string;
  sent: number;
  extra: number;
  /** The highest floor that was cleared, and the same as the game shows it, which starts later. */
  top: number;
  best: number;
  used: Record<string, number>;
  /** The theme that each slot offers. */
  next: Record<string, string>;
  slots: SavedExpedition[];
}
