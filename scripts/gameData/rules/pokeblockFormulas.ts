import type { PokeblockFight } from "../../../src/game/data/bosses/model/interfaces/pokeblockFight.ts";
import { toCodePattern } from "../gameCode/codePattern.ts";

/** The picture of a day with all tastes. */
export const ITEM_OF_ALL_TASTES: string = "mystery-candy";

/** What the picture of a taste is called, before the game's name for the taste. */
export const ITEM_OF_TASTE: string = "taste-";

/** What stands in the middle of the game's code and not among its settings. The formulas below have the same numbers in them. */
export const POKEBLOCK_CONSTANTS: Pick<
  PokeblockFight,
  | "criticalChance"
  | "lowestEffect"
  | "pauseAfterSpecial"
  | "firstAttack"
  | "firstSpecialShare"
  | "specialSpread"
  | "shortestPause"
  | "pauseSpread"
> = {
  criticalChance: 1 / 16,
  lowestEffect: 0.25,
  pauseAfterSpecial: 1,
  firstAttack: 0.3,
  firstSpecialShare: 0.35,
  specialSpread: 0.65,
  shortestPause: 0.92,
  pauseSpread: 0.16,
};

/** How the fight against the Pokéblock Boss goes. Checked in the same way as `FORMULAS`. */
export const POKEBLOCK_FORMULAS: Readonly<Record<string, RegExp>> = {
  "the stats of the Pokéblock Boss": toCodePattern(
    "Math.floor((Math.floor(2*@stats[@stat]*@share*@level/100)+5)*@growth*(@stat===@taste?1+@getSettings().LIKE:1))",
  ),
  "the rank of the Pokéblock Boss": toCodePattern(".UNDERGROUND.RANK_STAT**(@bar.r||0),"),
  "the share of the Pokéblock Boss's base stats": toCodePattern("=@getSettings().BST/@sum,@level=@bar.lv,"),
  "the HP of the Pokéblock Boss": toCodePattern(
    "=Math.floor((Math.floor(2*@stats.hp*@share*@level/100)+@level+10)*@growth);",
  ),
  "the HP of one of its bars": toCodePattern("Math.round(@hitPoints*@getSettings().HP_K*(@bar.hp??1))"),
  "the damage against the Pokéblock Boss": toCodePattern(
    "Math.floor(Math.floor(Math.floor(2*@level/5+2)*@power*@attack/Math.max(1,@defense))/50)+2",
  ),
  "an attack on the Pokéblock Boss": toCodePattern(
    '=@member.cat==="atk"?@boss.stats.def:@boss.stats.spd,@critical=@drawNumber()<1/16,@luck=.85+.15*@drawNumber(),' +
      "@damage=Math.round(@calculate(@member.L,@member.mv.power,@member.st[@member.cat],@defense)*@member.stab*" +
      "Math.max(.25,@getEffect(@member.mv.type,@boss.types))*@luck*(@critical?1.5:1)*@factor*@settings.TEAM_K)",
  ),
  "who attacks the Pokéblock Boss": toCodePattern(
    '@stats=@game.cardStats(@pokemon),@attack=@game.bestMoveAgainst(@pokemon,@boss.types),@stat=@attack.cat==="spec"?"spa":"atk";' +
      "return{m:@pokemon,st:@stats,mv:@attack,cat:@stat,L:Math.min(100,@pokemon.level)," +
      "stab:@game.DEX[@pokemon.id].types.includes(@attack.type)?1.5:1,hp:@stats.hp,",
  ),
  "the attack against the Pokéblock Boss": toCodePattern(
    "=@power*@getAccuracy(@move,@pokemon)/100*(@species.types.includes(@entry.type)?1.5:1)*@effect*@getStat(@species,@entry);" +
      "@value>@best&&(@best=@value,@chosen=@move)}return!@chosen||@best<=0?@getMain(@pokemon):",
  ),
  "the stat that chooses an attack": toCodePattern(
    '=(@species,@move)=>@move.cat==="phys"?@species.stats.atk:@species.stats.spa',
  ),
  "the HP against the Pokéblock Boss": toCodePattern(
    "hp:Math.floor(@stats.hp*@getLevelFactor(@pokemon.level)*@settings.HP_BOOST*(@pokemon.hpMult||1))",
  ),
  "the bars of the Pokéblock Boss": toCodePattern(
    "for(;@damage>=@hitPoints&&@bar<@bars.length-1;)@damage-=@hitPoints,@bar++,",
  ),
  // It counts from 0, so before the first bar is empty it is the one that the boss begins with.
  "how far a team has come against the Pokéblock Boss": toCodePattern(
    "{boss:@day.boss,taste:@day.taste,step:@bar,pct:@left/@boss.hp,",
  ),
  // The words stand in `names.ts`, and how a rank is written in `rankNumeral.ts`.
  "the name of a bar of the Pokéblock Boss": toCodePattern(
    'stepName:(@place,@taste)=>{const @bar=@getBars(@taste)[@place];return @bar.r?@translate("Rang {r}",{r:@toNumeral(@bar.r)}):' +
      '@translate("Nv. {n}",{n:@bar.lv})}',
  ),
  "the numeral of a rank": toCodePattern(
    '=@rank=>["I","II","III","IV","V","VI","VII","VIII","IX","X"][Math.floor(@rank)-1]+(@rank%1?"+":"")',
  ),
  "which bars the Pokéblock Boss has": toCodePattern(
    "=@taste=>@isMulti(@taste)?@getSettings().MULTI.STEPS:@getSettings().STEPS;",
  ),
  "the first attacks on the Pokéblock Boss": toCodePattern(
    "({hit:.3+@place*@settings.HIT_S/@count,sp:@settings.SPECIAL_S*(.35+.65*@place/@count)})",
  ),
  "how often the Pokéblock Boss is attacked": toCodePattern(
    "@times[@place].hit=@now+@settings.HIT_S*(.92+.16*@drawNumber())",
  ),
  "the special attacks on the Pokéblock Boss": toCodePattern(
    "@times[@place].sp=@now+@settings.SPECIAL_S,@times[@place].hit=Math.max(@times[@place].hit,@now+1)",
  ),
  "how often the Pokéblock Boss strikes": toCodePattern(
    '=@settings.BOSS_S/(@day.taste==="spe"?1+@settings.LIKE:1),@moves=@settings.MOVES[@day.boss];' +
      "let @next=@pause,@turn=Math.floor(@drawNumber()*@moves.length);",
  ),
  "the end of the fight against the Pokéblock Boss": toCodePattern(",@now>=@settings.RIPOSTE_S)break;"),
  "whom the Pokéblock Boss strikes": toCodePattern(
    "(@hitsAll?@living:[@living[Math.floor(@drawNumber()*@living.length)]]).map(",
  ),
  "how hard the Pokéblock Boss strikes": toCodePattern(
    '=@move.cat==="spec"?@member.st.spd:@member.st.def,@damage=Math.round(@calculate(@boss.level,@power,@attack,@defense)*@ownType*' +
      "@getEffect(@move.type,@game.DEX[@member.m.id].types)*(.85+.15*@drawNumber())*(@hitsAll?@settings.SPREAD_X:1)*@settings.BOSS_K)",
  ),
  "the pictures of the tastes": toCodePattern(
    `=Object.fromEntries(@stats.map(@stat=>[@stat,"${ITEM_OF_TASTE}"+@flavors[@stat]]))`,
  ),
  "the picture of a day with all tastes": toCodePattern(
    `=@day=>@day&&!@getBoss().isMulti(@day.taste)?@getBoss().itemOf(@day.taste):"${ITEM_OF_ALL_TASTES}"`,
  ),
  "who may go to the Pokéblock Boss": toCodePattern('=@pokemon=>!!@pokemon&&@getGame().groupOf(@pokemon.reg)!=="to"'),
};
