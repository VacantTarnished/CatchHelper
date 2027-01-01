/** What the player should do with the attacks of a Pokémon. */
export const SwitchKind: {
  /** Switch off all but the named ones. */
  readonly LeaveOn: "leaveOn";
  /** Switch the named ones on again. */
  readonly SwitchOn: "switchOn";
  readonly SwitchAllOn: "switchAllOn";
} = {
  LeaveOn: "leaveOn",
  SwitchOn: "switchOn",
  SwitchAllOn: "switchAllOn",
} as const;

export type SwitchKind = (typeof SwitchKind)[keyof typeof SwitchKind];
