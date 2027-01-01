import type { OpenFight } from "../interfaces/openFight";

/**
 * Looks at the page and says whether the popup for choosing a team, whose head it is given, is open for a fight of its kind. Nothing when it
 * isn't, or when the page looks different from what is known. It runs on every opened popup and is loaded with the game's page, so it does no
 * more than look, and starts what works the team out with `import()`.
 */
export type FindFight = (head: Element) => OpenFight | undefined;
