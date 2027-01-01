import { describe, expect, it } from "vitest";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import { RULES } from "../../../scripts/gameData/rules/checkedRules";
import { checkRules } from "../../../scripts/gameData/rules/ruleCheck";

const CONDITIONS: string = [
  "STATUS_FX:{STAT:{burn:['atk',.75],poison:['spa',.75],sleep:['def',.75],freeze:['spd',.75]},DOT_TURNS:5,PARA_TURNS:3}",
  "BOSS_STATUS:{HURT:60,DOT_TURNS:4,LOCK_MAX:2,LOCK_CD:2,PARA_BLOCK:.2,FADE:{sleep:[2,1],freeze:[2,1],paralysis:[3,2,1]}}",
  "STATUS_RESIST:{STEP:.6,FLOOR:.25,ON:['sleep','freeze','paralysis']},STATUS_MOVE_CHANCE:.3",
  "FULL_PARA_CHANCE:.25,THAW_CHANCE:.25,CONFUSION_SELF_HIT:.33",
].join();
const BOSSES: string = [
  "LEGEND_ZONE:{HP:3,POWER:.5,COUNTER:.3,RAGE:8,BURST:1,RAGE_TEAM:!0,AURA:1},MEGA_CHAPTER:{POWER:.6,HP:4},RAID:{AURA:1,LEVEL:100,MINE:2,LEGENDS:1,BOT_STATS:1},ROAMING:{MIN_LEVEL:100}",
  "ELITE:{OVER:.1,HURT:{1:44,2:48,3:52,4:56,5:60},RESIST:{1:.92,2:.84,3:.76,4:.68,5:.6},BASE:{hp:2.7,power:1}",
  "HP:{1:1,2:1,3:1,4:1,5:1},POWER:{1:1,2:1,3:1,4:1,5:1},LEGENDS:1,LEAGUE:{POWER:{1:1,2:1,3:1,4:1,5:1}}},ENEMY_HP_PER_ALLY:.7",
].join();
const TIMES: string = "STEP_MS:650,MULTI_HIT_GAP_MS:110,SPEEDS:[1,4],SPEED_PACE:{4:3}";
const TRAINERS: string = "GYM_HP_MULT:1.3,GYM_TEAM_EXP:.7,GYM_DAMAGE:1.3";
const FIGHT: string =
  "TEAM_SIZE:6,DOUBLE_CHANCE:.3,CRIT_CHANCE:1/24,CRIT_MULT:1.5,TYPE_EFF_MAX:4,TYPE_EFF_MIN:0,STALL_ROUNDS:8,MAX_ROUNDS:200,DRAIN:{'giga-drain':.1}";

describe("checkRules", () => {
  it("stops when a number that our formulas rely on has changed", () => {
    const guards: string = "GUARD_MULT:2,GUARD_EVERY:10,GUARD_POOL:10,CAMP:.17,FLOORS:1e3";
    const levels: string =
      "LV0:30,STEP:.8,FOE_RANKS:{FROM:100,EVERY:50,AFTER:.01},EXTRA_FIGHTS:{FROM:250,TO:400,MAX:2}";
    const starts: string = "START_FLOORS:[25,50,75,100,150],START_BONUS:{50:1.05,75:1.1,100:1.2,150:1.3}";
    const underground: string = `UNDERGROUND:{RANK_MAX:5,RANK_STAT:1.2,TEAM:3,PER_DAY:8,PER_BOUGHT:[1,1,0],SLOTS:1,${guards},${levels},${starts}}`;
    const tastes: string =
      "TASTES:{MAX:25,CAP:.2,LIN:.4,DIS0:.2},SHINY_DEX:{MAX:.2,STEPS:10},ARCEUS_FORM_STAT:.01,ARCEUS_ALL_STAT:.2";
    const fights: string =
      "MAX_LEVEL:100,HP_LEVEL_SCALE:1.5,HP_LEVEL_MAX:2.5,HP_BOOST:1.1,LEVEL_GAP:1.06,ENEMY_DAMAGE:{wild:.85,trainer:.9,static:1}";
    // The names of variables change with every version of the game, and a dollar sign can be in them.
    const formula: string = "a=()=>Math.floor((Math.floor(2*pt[$s]*j$/100)+5)*ya)";
    const startMenu: string = "g=()=>[1,...(i().START_FLOORS||[]).filter(b$=>ra()>=b$)]";
    const movesLeft: string =
      "const X$=x$.filter(([,Sa])=>!ft.includes(Sa));return X$.some(([Sa,f$])=>Sa<=m.level&&ta(f$,m)>0)?X$:[...x$]";
    const switchedOff: string = `y$=m$=>m$.ban??(0),J=()=>{${movesLeft}}`;
    const code: string = `t.CONFIG={${underground},${tastes},${fights},${FIGHT},${CONDITIONS},${BOSSES},${TRAINERS},${TIMES}},${formula},${startMenu},${switchedOff}`;
    const check: () => void = () => {
      checkRules(code, parseScript(code));
    };

    expect(check).toThrow(
      `UNDERGROUND.RANK_STAT was ${RULES.rankFactor} and is now 1.2; UNDERGROUND.STEP was 0.7 and is now 0.8`,
    );
    expect(check).toThrow('UNDERGROUND.START_BONUS was {"50":1.05,"75":1.1,"100":1.15,"150":1.3} and is now {');
    expect(check).toThrow("; THAW_CHANCE was 0.2 and is now 0.25; ");
    expect(check).toThrow('; SPEED_PACE was {"4":2.5} and is now {"4":3}; ');
    expect(check).toThrow("the formula for how long a hit is shown looks different");
    expect(check).toThrow('; DRAIN was {} and is now {"giga-drain":0.1}; ');
    expect(check).toThrow("the formula for the turn of a confused Pokémon looks different");
    expect(check).toThrow("the formula for the damage looks different");
    expect(check).toThrow("the formula for the rank of an opponent looks different");
    expect(check).toThrow("the formula for the damage against the Pokéblock Boss looks different");
    expect(check).toThrow("the formula for the moves that a Pokémon forgets looks different");
    expect(check).toThrow("the formula for the level on a floor of the Candy Factory looks different");
    expect(check).not.toThrow("the formula for the floors to start on looks different");
    expect(check).not.toThrow("switched off");
    expect(check).not.toThrow("the attacks that are left to a Pokémon");
    expect(check).not.toThrow("the formula for a stat looks different");
  });
});
