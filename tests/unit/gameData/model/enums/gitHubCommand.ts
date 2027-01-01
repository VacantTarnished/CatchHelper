/** The questions that the daily check asks GitHub's command line. */
export const GitHubCommand: {
  readonly ListIssues: "issue list";
  readonly ListLabels: "label list";
} = {
  ListIssues: "issue list",
  ListLabels: "label list",
} as const;

export type GitHubCommand = (typeof GitHubCommand)[keyof typeof GitHubCommand];
