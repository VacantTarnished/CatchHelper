/** The elements that CatchHelper shows in the game's page, by the names that they have there. */
export const PanelName: {
  readonly Recommendation: "catchhelper-panel";
  readonly Estimate: "catchhelper-estimate";
  readonly TeamRow: "catchhelper-team-row";
  readonly Leveling: "catchhelper-leveling";
  readonly SettingsEntry: "catchhelper-settings-entry";
  readonly SettingsPage: "catchhelper-settings-page";
  readonly SettingsEnd: "catchhelper-settings-end";
} = {
  Recommendation: "catchhelper-panel",
  Estimate: "catchhelper-estimate",
  TeamRow: "catchhelper-team-row",
  Leveling: "catchhelper-leveling",
  SettingsEntry: "catchhelper-settings-entry",
  SettingsPage: "catchhelper-settings-page",
  SettingsEnd: "catchhelper-settings-end",
} as const;

export type PanelName = (typeof PanelName)[keyof typeof PanelName];
