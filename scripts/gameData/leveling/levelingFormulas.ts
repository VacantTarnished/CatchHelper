import { toCodePattern } from "../gameCode/codePattern.ts";

/** What a level costs, what the candies give, and how high a Pokémon can get. Checked in the same way as `FORMULAS`. */
export const LEVELING_FORMULAS: Readonly<Record<string, RegExp>> = {
  // --- What a level costs ---
  "the XP that a level costs at first": toCodePattern("=@level=>Math.floor(.8*Math.pow(@level,2.4)+10)"),
  "how much more a chapter takes than the one before": toCodePattern(
    "get CHAPTER_TIME_RATIO(){return(this.PACE.lastMin/this.PACE.firstMin)**(1/(this.PACE.chapters-1))}",
  ),
  "from where on the XP of a level grows": toCodePattern(
    "=()=>[{from:@settings.XP_GROWTH_FROM,step:@game.STORY.REGIONS[0].ace[1]},...@game.STORY.REGIONS.filter(@region=>@region.base)",
  ),
  "how the XP of a level grows": toCodePattern(
    "@level>@stage.from&&(@growth*=(@settings.CHAPTER_TIME_RATIO**(1/@stage.step)*@settings.XP_GROWTH_EXTRA)**(@level-@stage.from))",
  ),
  "how much more a level costs in a region": toCodePattern(
    "=@region=>@settings.REGION_XP?.[@region.key]??@region.xp??1",
  ),
  "the XP that a level costs": toCodePattern(
    "=(@level,@pokemon)=>Math.floor(@getCost(@level)*@getGrowth(@level).g*@settings.XP_SCALE*@getFactor(@getRegion())*" +
      "@settings.UNDERGROUND.RANK_XP**@getRank(@pokemon))",
  ),
  "what happens to XP beyond a level": toCodePattern(
    "for(@pokemon.xp+=Math.round(@xp);@pokemon.level<@cap&&@pokemon.xp>=@getXp(@pokemon.level,@pokemon);)" +
      "@pokemon.xp-=@getXp(@pokemon.level,@pokemon),@pokemon.level++,",
  ),

  // --- The candies ---
  "the names of the candies": toCodePattern(
    '"exp-candy-s":"Bonbon Exp. S","exp-candy-m":"Bonbon Exp. M","exp-candy-xl":"Bonbon Exp. XL","exp-candy-big":"Bonbon Exp. Big"',
  ),
  "the XP of an Exp. Candy": toCodePattern(
    "@getXp=(@level,@region)=>@getCost(@level)*@getGrowth(@level).g*@getFactor(@region);" +
      "return Math.round(@candy.xp*(@settings.EXP_CANDY_MULT??1)*" +
      "@getXp(@getAce(@current,@candy.badges),@current)/@getXp(@getAce(@first,@candy.badges),@first))",
  ),
  "the price of an Exp. Candy": toCodePattern("Math.round(@settings.EXP_CANDIES[@item.id].price*@getFactor())"),
  "when the shop sells an Exp. Candy": toCodePattern(
    "=@item=>@item.badges??@settings.EXP_CANDIES[@item.id]?.badges??0,@isSold=@other=>@countBadges()>=@getBadges(@other);",
  ),
  "the badges that the shop counts": toCodePattern(
    "=()=>@game.STORY.chaptersOf(@getRegion().key).filter(@place=>@place<(@save.adv?.unlocked||0)&&" +
      '@game.STORY.CHAPTERS[@place].steps.some(@step=>@step.kind==="gym"&&@step.badge)).length',
  ),
  "what a Rare Candy gives": toCodePattern(
    "=@pokemon=>@isCapped(@pokemon)?{levels:0,evolve:null}:@gain(@pokemon,@getXp(@pokemon.level,@pokemon)-@pokemon.xp)",
  ),
  "whose bag a Pokémon of linked regions can use": toCodePattern(
    '=@pokemon=>!@save.link||(@save.link.side==="from"?@getHome(@pokemon)!==@save.link.to:@getHome(@pokemon)===@save.link.to)',
  ),
  "the region that the player is in": toCodePattern(
    'if(@save.link?.side==="from")return @game.STORY.REGIONS.find(@region=>@region.key===@save.link.from);' +
      "let @chapter=@save.adv?.unlocked||0;for(;@chapter>0&&!@game.STORY.regionOf(@chapter).open;)@chapter--;",
  ),
  "the regions that are open": toCodePattern("for(const @key of @save.travel?.to||[]){const @region="),

  // --- How high a Pokémon can get ---
  "the level of a gym leader": toCodePattern(
    "if(this.CHAPTERS[@place].ace!=null)return this.CHAPTERS[@place].ace;" +
      "const @before=this.chaptersOf(@region.key).filter(@other=>@other<@place&&this.CHAPTERS[@other].ace==null).length;" +
      "return @region.ace[0]+@region.ace[1]*@before+(this.CHAPTERS[@place].aceUp||0)}",
  ),
  "the level cap of a chapter": toCodePattern(
    "=this.aceOf(@place)+(@chapter.capMargin??(@chapter.league?@settings.LEAGUE_CAP_MARGIN:@settings.LEVEL_CAP_MARGIN));" +
      "return @chapter.league&&@chapter.capMargin==null&&!@chapter.steps.some(@step=>@step.champion)?" +
      "Math.min(@cap,Math.max(...this.leagueOf(@place).map(@other=>this.aceOf(@other)))):@cap}",
  ),
  "the chapter whose cap holds": toCodePattern(
    "return @chapters[@chapters.length-1]<@unlocked?null:@chapters.find(@chapter=>{if(@chapter<@unlocked)return!1;" +
      "const @gyms=this.gymsOf(@chapter);return(@everyCap||@gyms.any)&&" +
      "!(@gyms.champions.length&&@gyms.champions.some(@badge=>@adventure?.badges?.includes(@badge)))})??null}",
  ),
  "the level cap": toCodePattern(
    "for(const @region of this.REGIONS){if(!@region.ace||!@region.key||!@region.open)continue;" +
      "const @next=this.nextGymOf(@region.key,@adventure);if(@next!=null)return Math.min(@highest,this.capOf(@next));",
  ),
  "the level cap of linked regions": toCodePattern(
    "=()=>@game.STORY.levelCap(@save.adv),@getCap=@pokemon=>@save.link&&@pokemon?" +
      "@game.STORY.regionCap(@save.adv,@getHome(@pokemon)):@getUsualCap()",
  ),

  // --- The day care and the ranks ---
  "whom a guest of the day care feeds": toCodePattern(
    "=@pool.filter(@pokemon=>@getFamily(@pokemon.id)===@family&&!@isCapped(@pokemon))",
  ),
  "how much more a shiny guest of the day care gives": toCodePattern(
    "mult:@guest.mon.shiny?@settings.SHINY_CANDY_MULT:1,",
  ),
  "the family of a Pokémon": toCodePattern(
    "for(@game.FORMS?.isMega?.(@id)&&(@id=@game.FORMS.baseOf(@id));@evolutions[@id];)@id=@evolutions[@id].from;return @id}",
  ),
  "who no longer evolves": toCodePattern("if(@getRank(@pokemon))return!0;const @group=@getGroup(@pokemon.reg),"),
  "when a Pokémon can rank up": toCodePattern('@pokemon.level<@game.CONFIG.MAX_LEVEL?@translate("Au niveau 100"):'),
};
