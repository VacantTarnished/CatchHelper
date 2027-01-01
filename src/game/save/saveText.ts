// The sign-in token lies next to the save. Nothing but this key is ever read.
const SAVE_KEY: string = "gachamon-save-v1";

/** The save as the game wrote it, or nothing when there is none. */
export function getSaveText(): string | null {
  try {
    return localStorage.getItem(SAVE_KEY);
  } catch {
    // A browser that is set to block all cookies and site data refuses this.
    return null;
  }
}
