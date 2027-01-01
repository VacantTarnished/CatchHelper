import { toCodePattern } from "../gameCode/codePattern.ts";

/** Room for code between two parts of a formula that doesn't matter for it. */
const SOME_CODE: RegExp = /.{0,400}/;
const LITTLE_CODE: RegExp = /.{0,120}/;

/**
 * The game's formulas that the extension calculates with too, as they stand in the game's code, with a placeholder for each
 * name. When the game changes one, it isn't found anymore: look what is different, correct our own formula, then this one.
 */
export const FORMULAS: Readonly<Record<string, RegExp>> = {
  "a stat": toCodePattern("Math.floor((Math.floor(2*@stats[@stat]*@level/100)+5)*"),
  "the HP": toCodePattern("Math.floor((Math.floor(2*@stats.hp*@level/100)+@level+10)*"),
  "the damage": toCodePattern(
    "@levelFactor=2*@battle.lvl(@attacker)/5+2,@otherFactors=@levelFactor*@power*@attack/@defense/50+2",
    { otherFactors: SOME_CODE },
  ),
  "the bonus for shiny Pokémon": toCodePattern("Math.min(@steps,Math.floor(@caught*@steps/@count))"),
  "who may fight in linked regions": toCodePattern(
    "!@save.link||@getRegionOf(@place)===@save.link.to==(@getHomeOf(@pokemon)===@save.link.to)",
  ),
  // An expedition runs with the settings of a new player, where the game always sends the one who does best.
  "the start of an expedition": toCodePattern("const @save=@game.S,@newSave=@game.freshState();@newSave.mons="),
  "the bonus for the forms of Arceus": toCodePattern(
    "@isArceus(@pokemon.id)&&@isOwn(@pokemon)?@countForms()>=@countAll()?@settings.ARCEUS_ALL_STAT:@countForms()*@settings.ARCEUS_FORM_STAT:0",
  ),
  "which forms of Arceus count for the bonus": toCodePattern(
    "new Set(@owned.filter(@one=>@getRank(@one)>=5&&@isArceus(@one.id)).map(@one=>@one.id)).size",
  ),
  "what the bonus for the forms of Arceus is added to": toCodePattern(
    "(1+@getShinyBonus(@pokemon))*(1+@getArceusBonus(@pokemon))*(@pokemon.statMult||1)*@settings.UNDERGROUND.RANK_STAT**",
  ),
  "who fights an opponent": toCodePattern("if(@game.S.autoSwitch===!1||!@opponents.length)return @team;@rating.sort(", {
    rating: LITTLE_CODE,
  }),
  "how well a Pokémon does": toCodePattern("={v:Math.log2(@dealt/@taken),in:@dealt,out:@taken,"),
  "the guards": toCodePattern(
    ".sort((@one,@other)=>@addUpStats(@other)-@addUpStats(@one)).slice(0,@getSettings().GUARD_POOL)",
  ),
  "the level of an opponent": toCodePattern(
    "Math.min(100,Math.round(@getSettings().LV0+(@floor-1)*@getSettings().STEP))",
  ),
  "the damage that opponents deal": toCodePattern("(@settings.ENEMY_DAMAGE[@battle.kind]??1)*(@battle.power||1)"),
  "what kind of opponent a wild Pokémon is": toCodePattern('type:"trainer",trainer:"Sauvage",'),
  "what kind of opponent a guard is": toCodePattern('type:"trainer",trainer:"Gardien",'),
  "the rank of an opponent": toCodePattern(
    "@rank=(@floor-@ranks.FROM)/@ranks.EVERY,@highest=@getSettings().RANK_MAX;" +
      "if(@rank>=@highest)return{low:@highest,high:@highest,p:1};" +
      "const @next=Math.floor(@rank)+1;return{low:@next-1,high:@next,p:@rank%1}",
  ),
  "how opponents grow beyond the last rank": toCodePattern(
    "1+Math.max(0,@floor-(@ranks.FROM+@getSettings().RANK_MAX*@ranks.EVERY))*(@ranks.AFTER||0)",
  ),
  "the number of opponents": toCodePattern("@extra.MAX*Math.min(1,(@floor-@extra.FROM)/(@extra.TO-@extra.FROM))"),
  "the camps": toCodePattern('if(@drawNumber()<@getSettings().CAMP&&(@fights.push({...@common,type:"heal"'),
  "the rest before a guard": toCodePattern(
    '.GUARD_EVERY&&@floor%@getSettings().GUARD_EVERY===0){@fights.push({...@common,type:"heal"',
  ),
  "the floors to start on": toCodePattern(
    "[1,...(@getSettings().START_FLOORS||[]).filter(@floor=>@getRecord()>=@floor)]",
  ),
  "the player's record": toCodePattern("Math.max(@underground.top||0,@underground.best||0)"),
  "where the attacks stand that a player has switched off": toCodePattern("=@pokemon=>@pokemon.ban??("),
  // When no attack with power is left at its level, a Pokémon keeps all.
  "the attacks that are left to a Pokémon": toCodePattern(
    "const @left=@learned.filter(([,@move])=>!@switchedOff.includes(@move));" +
      "return @left.some(([@level,@name])=>@level<=@pokemon.level&&@getPower(@name,@pokemon)>0)?@left:[...@learned]",
  ),
  "the moves that a Pokémon forgets": toCodePattern(
    "if(@getHit(@move[1])>@hardest)@hardest=@getHit(@move[1]),@kept.push(@move);" +
      "else if(@families[@move[1]].size>1&&!@neverForgotten[@pokemon.id]?.includes(@move[1]))@forgotten.add(@move);",
  ),
  "the moves that nobody learns": toCodePattern(
    ".MOVE_RECHARGE.includes(@learned[@place][1])&&@learned.splice(@place,1)",
  ),
  "the moves from a stage that no longer evolves": toCodePattern(
    "[@id,@ended]of Object.entries(@table))for(const @later of @ended)@evolutions[@later]??={from:+@id,family:!0}",
  ),
  "when no other Arceus may go to the Underground": toCodePattern(
    "@isSameKind=@other=>!!@other&&@game.isArceus(@other.id)&&!@other.shiny==!@pokemon.shiny;" +
      "return Object.keys(@used).some(@uid=>@isSameKind(@game.getMon(@uid)||@away.find(@one=>@one.uid===@uid)))" +
      '?"day":@away.some(@isSameKind)?"out":null',
  ),
  "who may go to the Underground": toCodePattern(
    'const @reason=@game.can(@pokemon,"region","sinnoh");if(@reason)return @reason;' +
      "if(@getState().used[@pokemon.uid])return @translate(@usedToday);const @arceus=@findArceus(@pokemon);" +
      'return @arceus?@translate(@arceus==="day"?',
    { usedToday: LITTLE_CODE },
  ),
};
