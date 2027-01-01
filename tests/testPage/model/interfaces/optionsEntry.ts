/** An entry in the game's popup with its settings. */
export interface OptionsEntry {
  group: string;
  id: string;
  name: string;
  /** The game's variable with the color of its icon. */
  color: string;
  /** Whether the game marks it as new. */
  fresh?: boolean;
}
