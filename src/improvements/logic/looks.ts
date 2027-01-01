import type { Look } from "./model/interfaces/look";

/** So a chance is wrong by less than a point, usually. With fewer fights nothing is decided. */
export const USUAL_FIGHTS: number = 3000;

/** Enough nearly always. The one who helps most is among the first three, and most gains are far larger than luck. */
export const USUAL_LOOK: Look = {
  effort: { hasFirstChoice: true, letsKeptLeave: false, rounds: [{ newcomers: 16, tries: 100 }], mostTeams: 3 },
  rounds: [
    { teams: 6, fights: 500 },
    { teams: 2, fights: USUAL_FIGHTS },
    { teams: 2, fights: 10000 },
    { teams: 2, fights: 30000 },
  ],
};

/**
 * For when the usual one finds nobody, such as where the team wins nearly always, and a few tries can't tell who helps a little. Or where only
 * those help who don't look like it.
 */
export const CAREFUL_LOOK: Look = {
  effort: {
    hasFirstChoice: false,
    letsKeptLeave: false,
    rounds: [
      { newcomers: 60, tries: 40 },
      { newcomers: 16, tries: 300 },
    ],
    mostTeams: 4,
  },
  rounds: [
    { teams: 12, fights: 1000 },
    { teams: 5, fights: USUAL_FIGHTS },
    { teams: 3, fights: 10000 },
    { teams: 2, fights: 30000 },
  ],
};

/** A team that leaves out somebody who was improved for it is a waste, but better than nobody more to improve. */
export const LAST_LOOK: Look = { ...CAREFUL_LOOK, effort: { ...CAREFUL_LOOK.effort, letsKeptLeave: true } };
