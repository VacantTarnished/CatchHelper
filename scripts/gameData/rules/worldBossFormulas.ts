import type { EliteTier } from "../../../src/game/data/bosses/model/interfaces/eliteTier.ts";
import type { WorldBossStrength } from "../../../src/game/data/bosses/model/interfaces/worldBossStrength.ts";
import { toCodePattern } from "../gameCode/codePattern.ts";
import { ELITE_FACTORS, SHINY_ELITE_FACTORS, USUAL_STRENGTH } from "./worldBossElite.ts";

const SOME_CODE: RegExp = /.{0,800}/;
const ALL_FACTORS: readonly EliteTier[] = [...ELITE_FACTORS, SHINY_ELITE_FACTORS];

/** How a team does against the shields of the weekly world boss, and how that fights as an Elite. Checked in the same way as `FORMULAS`. */
export const WORLD_BOSS_FORMULAS: Readonly<Record<string, RegExp>> = {
  // The shiny bonus is the same for all here, and tastes don't count.
  "how strong a Pokémon is against the world boss's shield": toCodePattern(
    "@factor=(@pokemon.shiny?1+@settings.CONFIG.SHINY_STAT_BONUS:1)*" +
      "@settings.CONFIG.UNDERGROUND.RANK_STAT**@getGame().rankOf(@pokemon)," +
      "@getStat=@base=>Math.floor((Math.floor(2*@base*@pokemon.level/100)+5)*@factor);" +
      "return Math.max(@getStat(@stats.atk),@getStat(@stats.spa))",
  ),
  // Whoever is stronger adds more to both parts of the damage, so the strongest are always the best team.
  // The favored types of the second shield count for the damage, but not for the time.
  "the strength that the time against the world boss's shield goes by": toCodePattern(
    "(@team){const @sum=@team.reduce((@before,@pokemon)=>@before+@getStrength(@pokemon),0),@rules=@getRules();" +
      "return @sum?Math.min(@rules.MAX_S,",
  ),
  "how long a team attacks the world boss's shield": toCodePattern(
    "Math.min(@rules.MAX_S,Math.max(@rules.MIN_S,@rules.RUN_S*(@sum/@rules.REF)**@rules.RUN_EXP))",
  ),
  "the damage to the world boss's shield": toCodePattern(
    "dmg:Math.round(@getStrength(@pokemon)*@getRules().DPS*@seconds*@luck*@boost*@typeBonus)",
  ),
  "which types the second shield of the world boss favors": toCodePattern(
    "@shield?.two?Object.keys(@data.TYPES).filter(@type=>@data.TYPE_CHART[@type]?.[@shield.type]>1):[]",
  ),
  // One of its own types is enough, and a second one adds nothing.
  "who does more damage to the second shield of the world boss": toCodePattern(
    "const @favored=@getFavored(@shield);return @favored.length&&@getGame().DEX[@pokemon.id]?.types" +
      ".some(@type=>@favored.includes(@type))?@getRules().TYPE_BONUS:1",
  ),
  "who may attack the world boss's shield": toCodePattern(
    'if(!@owned.has(@pokemon.uid)||@seen.has(@pokemon.uid))return @translate("Choisis de 1 à {n} Pokémon.",{n:@getRules().TEAM});' +
      'if(@getGame().isArceus(@pokemon.id))return @translate("Arceus ne peut pas affronter Arceus.");if(@rests(@pokemon.uid,@shield))',
  ),
  "where the save has who rests from the second shield of the world boss": toCodePattern(
    '@saved=@save.wb||={},@state=@shield.two?@saved.s2||={}:@saved;return @shield.phase!=="shield"||(@state.ed!==@shield.n?',
  ),
  "who rests after an attack on the world boss's shield": toCodePattern(
    '.phase==="shield"&&!!@getState(@now).used?.[@uid]',
  ),
  "when those who rest are free again": toCodePattern(
    "@state.ed!==@now.n?Object.assign(@state,{ed:@now.n,day:@now.day,used:{},n:0,dmg:0}):" +
      "@state.day!==@now.day&&Object.assign(@state,{day:@now.day,used:{},n:0})",
  ),

  // --- The Elite, which fights in three forms ---
  "how strong the world boss is as an Elite": toCodePattern(
    `@powers=${toCode(ALL_FACTORS.map(({ power }: EliteTier) => power))},` +
      `@hitPoints=${toCode(ALL_FACTORS.map(({ hitPoints }: EliteTier) => hitPoints))},` +
      "@getKnobs=(@place,@form,@tier,@shiny)=>{const @zone=@getZone(@place)||{}," +
      "@own=@zone.elite?.[@form]?.[@tier]||@zone.elite?.[@tier]||{},@elite=@game.CONFIG.ELITE,@worldBoss=@game.WorldBoss;" +
      "if(@zone.wb&&@worldBoss?.trio?.()){const @strength=@worldBoss.trioHp(),@index=@shiny?5:@tier-1;" +
      "return{hp:@own.hp??@strength[@shiny?0:1]*@hitPoints[@index]," +
      "power:@own.power??@elite.BASE.power*(@strength[@shiny?2:3]??1)*@powers[@index]}}",
  ),
  "the usual strength of the world boss as an Elite": toCodePattern(
    "=(@state=@getState())=>@state.second?.hpx||@usual,@code," + `@usual=${toCode(listUsualStrength(USUAL_STRENGTH))},`,
    { code: SOME_CODE },
  ),
  "where the save has the strength of the world boss": toCodePattern(
    "(@saved.fight={first:@first,n:@state.n,fallAt:@state.fallAt,...@state.second?.fallAt?" +
      "{s2:@state.second.fallAt,type:@state.second.type,types:@state.second.types,hpx:@state.second.hpx}:{}})",
  ),
  "in which order the world boss takes its forms": toCodePattern(
    "for(let @place=@forms.length-1;@place>0;@place--){const @other=Math.floor(@draw()*(@place+1));" +
      "[@forms[@place],@forms[@other]]=[@forms[@other],@forms[@place]]}return Object.assign(@boss,{trio:@forms,ph:0,id:@forms[0]})",
  ),
  "how much the world boss can lose before it takes its next form": toCodePattern(
    "@boss.trio&&@boss.ph<@boss.trio.length-1?Math.max(1,Math.round(@game.maxHp(@boss)*(1-(@boss.ph+1)/@boss.trio.length))):0;",
  ),
  "when the world boss takes its next form": toCodePattern(
    "if(!@boss?.trio||!(@boss.hp>0)||@boss.ph>=@boss.trio.length-1||@boss.hp>@getLowest(@boss))return[];" +
      "const @before=@boss.id;return @boss.ph++,@boss.id=@boss.trio[@boss.ph],",
  ),
  "what every opponent loses by damage": toCodePattern(
    "=(@boss,@damage)=>(@boss.hp=Math.max(@getLowest(@boss),@game.curHp(@boss)-@damage),",
  ),
  "the strike of each form of the world boss": toCodePattern(
    "=(@zone,@form)=>{const @key=`${@zone.burst}-${@game.DEX[@form]?.types[0]}`;" +
      "return @zone.wb&&@data.MOVES[@key]?@key:@zone.burst}",
  ),
};

/** As the numbers stand in the game's code, which leaves out the zero before the point. */
function toCode(numbers: readonly number[]): string {
  return `[${numbers.map((number: number) => String(number).replace(/^0\./, ".")).join()}]`;
}

/** In the order in which the game and its save have the strength of a week. */
function listUsualStrength({ elite, shiny }: WorldBossStrength): number[] {
  return [shiny.hitPoints, elite.hitPoints, shiny.power, elite.power];
}
