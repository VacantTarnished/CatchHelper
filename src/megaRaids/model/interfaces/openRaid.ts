/** A Mega Raid whose sheet is open on the page while the player chooses a team for it. */
export interface OpenRaid {
  /** Opens the popup for the team. The game marks the raid on it. */
  button: HTMLElement;
  bossId: number;
}
