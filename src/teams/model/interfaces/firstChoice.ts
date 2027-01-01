/** How many a search looks at after the first look. */
export interface FirstChoice {
  /** Of those who can only attack. */
  mostAttackers: number;
  /** Of those who can give an opponent a condition. The first look doesn't see what that is worth, so there are more. */
  mostSupporters: number;
}
