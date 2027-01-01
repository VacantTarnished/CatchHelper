/** The elements of the game's settings popup that a page of our own goes by. */
export interface OptionsPlaces {
  /** The entry that ours stands right before. */
  entryBelow: HTMLElement;
  /** The entry whose page the game shows. */
  chosenEntry: HTMLElement;
  /** Where the game writes the page of the chosen entry. */
  page: HTMLElement;
  /** What comes after the page. */
  foot: Element;
  /** Whether the entries stand in one row above the page, only the chosen one with its name. */
  narrow: boolean;
}
