/** What differs between the sheets on the game's map. */
export interface MapSheet {
  title: string;
  /** What the sheet has besides the usual class. */
  className: string;
  /** Of the button that opens the popup. */
  attributes: string;
  /** The button that starts the fight, where the extension looks at it. */
  start?: string;
}
