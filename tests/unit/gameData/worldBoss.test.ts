import { describe, expect, it } from "vitest";
import { readWorldBoss } from "../../../scripts/gameData/bosses/worldBoss";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import { WORLD_BOSS_FORMULAS } from "../../../scripts/gameData/rules/worldBossFormulas";
import type { WorldBoss } from "../../../src/game/data/bosses/model/interfaces/worldBoss";
import type { WorldBossElite } from "../../../src/game/data/bosses/model/interfaces/worldBossElite";

const SETTINGS: string =
  "t.CONFIG={WORLDBOSS:{TEAM:6,PER_DAY:3,RUN_S:60,REF:1300,RUN_EXP:.5,MIN_S:20,MAX_S:80,TYPE_BONUS:1.5},ELITE:{CHROMA:{STAT:.15}},SHINY_STAT_BONUS:.1}";
const ZONE: string =
  '{id:10,wb:!0,hp:3.9,power:.8,region:"sinnoh",zone:x("hall"),weather:null,level:100,burst:"judgment"}';

/** Like in the game, where the zone of the world boss stands beside the lists of the others and under any name. */
function readBoss(...zones: readonly string[]): WorldBoss {
  const declared: string = zones.map((zone: string, index: number) => `,z${index}=${zone}`).join("");

  return readWorldBoss(
    parseScript(`${SETTINGS};(function(){const a=[{id:1,hp:9}]${declared};e.LegendZones={ZONES:a}})()`),
  );
}

describe("readWorldBoss", () => {
  it("reads the strength of the boss, and what counts against its shield", () => {
    expect(readBoss(ZONE)).toMatchObject({
      id: 10,
      region: "sinnoh",
      level: 100,
      hitPoints: 3.9,
      power: 0.8,
      counterMove: undefined,
      burstMove: "judgment",
      shield: {
        teamSize: 6,
        shinyBonus: 0.1,
        favoredTypeFactor: 1.5,
        time: { usualSeconds: 60, usualStrength: 1300, exponent: 0.5, fewestSeconds: 20, mostSeconds: 80 },
      },
    });
  });

  it("has the strength as an Elite, which the formulas make sure of", () => {
    const { tiers, shiny, usualStrength }: WorldBossElite = readBoss(ZONE).elite;

    expect(tiers).toHaveLength(5);
    expect(tiers[1]).toEqual({ hitPoints: 1.41, power: 0.618 });
    expect(shiny).toEqual({ hitPoints: 1, power: 0.885, statFactor: 1.15 });
    expect(usualStrength.elite).toEqual({ hitPoints: 1.64, power: 1.27 });
  });

  it("stops when there is no such zone, or more than one", () => {
    expect(() => readBoss()).toThrow("found 0");
    expect(() => readBoss(ZONE, ZONE)).toThrow("found 2");
  });

  it.each(['weather:"rain"', "night:!0,weather:null", "none:0"])(
    "stops when the place of the boss could change the damage (%s)",
    (surroundings: string) => {
      expect(() => readBoss(ZONE.replace("weather:null", surroundings))).toThrow("weather");
    },
  );

  it("stops when a number is missing", () => {
    expect(() => readBoss(ZONE.replace("hp:3.9,", ""))).toThrow("the hit points of the world boss");
  });
});

describe("the formulas for the shield", () => {
  const strength: string =
    "const l=(M.shiny?1+t.CONFIG.SHINY_STAT_BONUS:1)*t.CONFIG.UNDERGROUND.RANK_STAT**a().rankOf(M)," +
    "r=C=>Math.floor((Math.floor(2*C*M.level/100)+5)*l);return Math.max(r(N.atk),r(N.spa))";

  it("are found under any names, and no longer once the game has changed them", () => {
    const [formula]: RegExp[] = Object.values(WORLD_BOSS_FORMULAS);

    expect(formula?.test(strength)).toBe(true);
    expect(formula?.test(strength.replaceAll("N.", "$stats."))).toBe(true);
    expect(formula?.test(strength.replace("r(N.spa)", "r(N.spe)"))).toBe(false);
    expect(formula?.test(strength.replace("+5)*l", "+5)*l*2"))).toBe(false);
    expect(formula?.test(strength.replace("Math.max(", "Math.min("))).toBe(false);
  });

  it.each<[string, string, string, string]>([
    [
      "which types the second shield of the world boss favors",
      "at=(S=G())=>S?.two?Object.keys(t.TYPES).filter(I=>t.TYPE_CHART[I]?.[S.type]>1):[]",
      ">1)",
      ">=1)",
    ],
    [
      "who does more damage to the second shield of the world boss",
      "const J=at(I);return J.length&&n().DEX[S.id]?.types.some(e=>J.includes(e))?x().TYPE_BONUS:1",
      ".some(",
      ".every(",
    ],
    [
      "the strength that the time against the world boss's shield goes by",
      "function se(S){const I=S.reduce((e,h)=>e+V(h),0),J=x();return I?Math.min(J.MAX_S,",
      "+V(h)",
      "+V(h)*X(h)",
    ],
    [
      "where the save has who rests from the second shield of the world boss",
      'J=I.wb||={},e=S.two?J.s2||={}:J;return S.phase!=="shield"||(e.ed!==S.n?',
      "J.s2",
      "J.s3",
    ],
    [
      "how strong the world boss is as an Elite",
      "O$=[.505,.618,.767,.877,.96,.885],_e=[1.6,1.41,1.25,1.11,1,1],pt=(T,j,D,C)=>{const S=E(T)||{},R=S.elite?.[j]?.[D]||S.elite?.[D]||{},q=t.CONFIG.ELITE,g=t.WorldBoss;" +
        "if(S.wb&&g?.trio?.()){const f=g.trioHp(),Q=C?5:D-1;return{hp:R.hp??f[C?0:1]*_e[Q],power:R.power??q.BASE.power*(f[C?2:3]??1)*O$[Q]}}",
      "1.41",
      "1.4",
    ],
    [
      "the usual strength of the world boss as an Elite",
      "gt=(S=G())=>S.second?.hpx||ft,ee=()=>{},ft=[1.28,1.64,1.18,1.27],Y=3",
      "1.27",
      "1.3",
    ],
    [
      "in which order the world boss takes its forms",
      "for(let E=n.length-1;E>0;E--){const a=Math.floor(K()*(E+1));[n[E],n[a]]=[n[a],n[E]]}return Object.assign(R,{trio:n,ph:0,id:n[0]})",
      "(E+1)",
      "E",
    ],
    [
      "how much the world boss can lose before it takes its next form",
      "R.trio&&R.ph<R.trio.length-1?Math.max(1,Math.round(S.maxHp(R)*(1-(R.ph+1)/R.trio.length))):0;",
      "Math.round",
      "Math.floor",
    ],
    [
      "when the world boss takes its next form",
      "if(!K?.trio||!(K.hp>0)||K.ph>=K.trio.length-1||K.hp>H(K))return[];const n=K.id;return K.ph++,K.id=K.trio[K.ph],[{}]",
      "K.ph++,",
      "K.ph++,K.rage=0,",
    ],
    [
      "the strike of each form of the world boss",
      "A=(R,K)=>{const n=`${R.burst}-${S.DEX[K]?.types[0]}`;return R.wb&&t.MOVES[n]?n:R.burst}",
      "R.wb&&",
      "",
    ],
  ])("know %s", (name: string, code: string, from: string, to: string) => {
    expect(WORLD_BOSS_FORMULAS[name]?.test(code)).toBe(true);
    expect(WORLD_BOSS_FORMULAS[name]?.test(code.replace(from, to))).toBe(false);
  });
});
