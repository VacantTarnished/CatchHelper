import type { FightTimes } from "../../../src/game/data/model/interfaces/fightTimes.ts";
import type { WaitingTime } from "../../../src/game/data/model/interfaces/waitingTime.ts";
import { FIGHT_RULES } from "./fightRules.ts";
import type { CheckedSettings } from "./model/types/checkedSettings.ts";

// The game shows one thing after the other and waits for each. How long is written into the middle of its code, so the same numbers
// stand here and in the formulas (`timeFormulas.ts`), which notice a change. Not all have a formula.
// All are milliseconds at the slowest pace.

/** The length of a step, of which the game waits shares. */
const STEP: number = 650;
const HIT_GAP: number = 110;
/** The place of the last one when a whole team comes one shortly after the other. The first one waits for nobody. */
const LAST_PLACE: number = FIGHT_RULES.teamSize - 1;

/**
 * No numbers of the game, but measured: its own animations, played in an empty browser without the game (2026-12-29). An attack
 * lands after 180 to 1200 ms, on average of all 226 attacks with a power of 60 or more after this.
 */
const ATTACK_ANIMATION: number = 480;
const CONDITION_ANIMATION: number = 920;
/** When the move without damage flies from one Pokémon to the other. */
const THROWN_CONDITION_ANIMATION: number = 1380;

/** How long the game leaves the player to look at what has just happened. */
const HIT_PAUSE: number = STEP * 0.4;
const REMARK_PAUSE: number = 450;
const FAILURE_PAUSE: number = 400;
const NEW_CONDITION_PAUSE: number = 500;
const LOST_TURN_PAUSE: number = 600;
const HURT_PAUSE: number = 450;
const FAINT_PAUSE: number = 450;
const TRAINERS_FAINT_PAUSE: number = 250;
const SENT_PAUSE: number = 200;

const THROWN_MOVE: number = 320;
/** A banner opens and closes in the same time at every pace. */
const BANNER: number = 900;
const BANNER_FRAME: number = 300 + 200;
/** The boss gathers its strength, and then its strike spreads. */
const RAGE: number = 380 + 650;
/** The light around a boss that takes another form, and a moment to look at it. */
const FORM_CHANGE: number = 2250 + 300;
/** The ball flies, catches, opens, takes the Pokémon in, closes and flies back. */
const CALL_BACK: number = 380 + 140 + 200 + 560 + 160 + 340;
/** The ball flies and opens, and the Pokémon grows out of it. */
const SEND: number = 420 + 90 + 220 * 0.8 + 380;
/** The screen goes dark and light again. */
const SCENE_CHANGE: number = 420 + 180 + 420;
const START_PAUSE: number = 400;

const BOSS_IN: number = 420;
const PAUSE_BEFORE_TEAM: number = 300;
const LAST_OF_TEAM_WAITS: number = LAST_PLACE * 160;

/** After the change of the scene, before the balls fall into the healing machine. Nothing checks the 280. */
const BEFORE_BALLS_FALL: number = 320 + 280 + 340 + 300;
/** The game draws a part of how late a ball falls and how long that takes. The 780 are our number for both together. */
const BALLS_FALL: number = LAST_PLACE * 70 + 780;
/** The same animation twice for every ball, each a little later than the one before. */
const MACHINE_HEALS: number = 160 + LAST_PLACE * 60 + 2 * 520;
const BALLS_COME_BACK: number = 300 + LAST_PLACE * 70 + 380;
/** As long at every pace. */
const HEALED_TEAM_SHOWN: number = 1100 + 250;

const CHAMPIONS_CURTAIN: number = 560;
const CHAMPIONS_PICTURE: number = 300 + 220 + 1200;
/** The champion's and the player's, with "VS" between them. Nothing checks the 480. */
const BOTH_FACES: number = 200 + 480 + 1100;
/** How the picture and the faces come and go, in the same time at every pace. Nothing checks the 480 and the 360. */
const CHAMPIONS_FRAMES: number = 300 + 480 + 380 + 300 + 380 + 360 + 300;
const TRAINER_IN: number = 520;
const TRAINER_OUT: number = 380;
const TRAINER_THROWS: number = 150 + SEND + 250;
const HERO_OUT: number = 420;
const PAUSE_BEFORE_NEXT_FIGHT: number = 400;

const TURN: WaitingTime = toTime(STEP * 0.5);

/** The speeds that a player can choose, and what they are worth. */
const PACES: Readonly<Record<string, number>> = { 1: 1, 4: 2.5 };

export const FIGHT_TIMES: FightTimes = {
  paces: PACES,
  turn: TURN,
  hit: toTime(ATTACK_ANIMATION + HIT_PAUSE),
  remark: toTime(REMARK_PAUSE),
  furtherHit: toTime(HIT_GAP),
  miss: toTime(ATTACK_ANIMATION + FAILURE_PAUSE),
  statusMove: toTime(THROWN_MOVE),
  failure: toTime(FAILURE_PAUSE),
  conditionByStatusMove: toTime(THROWN_CONDITION_ANIMATION + NEW_CONDITION_PAUSE),
  conditionByAttack: toTime(CONDITION_ANIMATION + NEW_CONDITION_PAUSE),
  conditionEnd: toTime(REMARK_PAUSE),
  lostTurn: toTime(CONDITION_ANIMATION + LOST_TURN_PAUSE),
  hurt: toTime(CONDITION_ANIMATION + HURT_PAUSE),
  strikeOnAll: toTime(BANNER + ATTACK_ANIMATION + RAGE + HIT_PAUSE, BANNER_FRAME),
  formChange: toTime(FORM_CHANGE),
  faint: toTime(FAINT_PAUSE),
  faintOfTrainer: toTime(TRAINERS_FAINT_PAUSE + CALL_BACK),
  ownSent: toTime(CALL_BACK + SEND + SENT_PAUSE),
  opponentSent: toTime(SEND + SENT_PAUSE),
  bossStart: toTime(SCENE_CHANGE + BOSS_IN + PAUSE_BEFORE_TEAM + LAST_OF_TEAM_WAITS + SEND + START_PAUSE + TURN.paced),
  rest: toTime(
    SCENE_CHANGE + BEFORE_BALLS_FALL + BALLS_FALL + MACHINE_HEALS + BALLS_COME_BACK + TURN.paced,
    HEALED_TEAM_SHOWN,
  ),
  trainerStart: toTime(
    CHAMPIONS_CURTAIN +
      CHAMPIONS_PICTURE +
      BOTH_FACES +
      TRAINER_IN +
      TRAINER_THROWS +
      TRAINER_OUT +
      HERO_OUT +
      START_PAUSE +
      TURN.paced,
    CHAMPIONS_FRAMES,
  ),
  trainerEnd: toTime(TRAINER_IN + BANNER + TRAINER_OUT + CALL_BACK + PAUSE_BEFORE_NEXT_FIGHT, BANNER_FRAME),
};

function toTime(paced: number, fixed: number = 0): WaitingTime {
  return { paced: Math.round(paced), fixed };
}

/** Compared in the same way as `SETTINGS`. */
export const TIME_SETTINGS: CheckedSettings = {
  STEP_MS: STEP,
  MULTI_HIT_GAP_MS: HIT_GAP,
  SPEEDS: Object.keys(PACES).map(Number),
  SPEED_PACE: { 4: PACES[4] ?? 0 },
};
