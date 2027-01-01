/** Two regions that are linked until the league of the second one is won. */
export interface SavedLink {
  from: string;
  to: string;
  side: "from" | "to";
}
