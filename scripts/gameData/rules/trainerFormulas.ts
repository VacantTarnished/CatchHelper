import { toCodePattern } from "../gameCode/codePattern.ts";

/** Room for code between two parts of a formula that doesn't matter for it. */
const LITTLE_CODE: RegExp = /.{0,160}/;

/**
 * The fights against trainers one after another, in the Candy Factory and in the Elite League. Checked in the same way as `FORMULAS`.
 */
export const TRAINER_FORMULAS: Readonly<Record<string, RegExp>> = {
  // --- The Candy Factory ---
  "the level on a floor of the Candy Factory": toCodePattern(
    "if(@floor<=@next)return @level+(@nextLevel-@level)*(@floor-@last)/(@next-@last)}return 100}" +
      "const @getLevel=@place=>Math.min(100,Math.floor(@calculate(@place)))",
  ),
  "the rank on a floor of the Candy Factory": toCodePattern(
    "@floor<@getSettings().RANK_FROM?0:" +
      "Math.min(@getHighest(),1+Math.floor((@floor-@getSettings().RANK_FROM)/@getSettings().RANK_EVERY))",
  ),
  "how opponents grow in the Candy Factory": toCodePattern(
    "1+@getSettings().OVER_AFTER*" +
      "Math.max(0,@floor-(@getSettings().RANK_FROM+(@getHighest()-1)*@getSettings().RANK_EVERY))",
  ),
  "who is met in the Candy Factory": toCodePattern(
    "@one.id<=@last&&!@one.legendary&&!@one.mythical&&!@one.baby&&@one.types.includes(@type),@found=@game.POKEDEX.filter(" +
      "@other=>@isMet(@other)&&!(@game.EVOLUTIONS[@other.id]||[]).some(@evolution=>@evolution.to<=@last))",
  ),
  "how the opponents of a floor are drawn": toCodePattern(
    "Array.from({length:@getSettings().SIZE},()=>[@found[Math.floor(@drawNumber()*@found.length)].id,@level])",
  ),
  "the floors of the Candy Factory without opponents": toCodePattern(
    'if(@floor%@getSettings().STEP===0)return{type:"candy",',
  ),
  "the camps of the Candy Factory": toCodePattern(
    "=@floor%@getSettings().CAMP===0;if(@camp)for(const @member of @run.mons)delete @member.hp,",
  ),
  "who may go to the Candy Factory": toCodePattern(
    '@game().groupOf(@pokemon.reg)!=="to",@getPicked=()=>@game().teamMons(@game().eventTeam(@key)).filter(@accepts).slice(0,@getSettings().TEAM)',
  ),
  // --- The Elite League ---
  "the HP of a league trainer's Pokémon": toCodePattern(
    '@battle.kind==="gym"?@settings.GYM_HP_MULT*(@battle.gym.power||1)*' +
      "Math.max(1,@settings.TEAM_SIZE/@battle.enemies.length)**@settings.GYM_TEAM_EXP:1",
  ),
  "the damage of a league trainer's Pokémon": toCodePattern(
    '@battle.kind==="gym"?@settings.GYM_DAMAGE*(@battle.gym.power||1):',
  ),
  "the rest before a league trainer": toCodePattern('@rest&&@steps.push({...@place,name:@rest.name,type:"heal",'),
  "the team of an Elite League trainer": toCodePattern(
    "leagueElite:@tier,team:@trainer.team.map(([@id])=>[@id,@settings.MAX_LEVEL])",
  ),
  "the rank of an Elite League trainer's Pokémon": toCodePattern(
    "for(const @pokemon of @team)@pokemon.rank=@pokemon.elite=@tier,",
  ),
  "the ranks that count in the Elite League": toCodePattern(
    "@tower.foe?0:@save.adv?.zone?.elite||@save.adv?.league?.tier",
  ),
  "when an Elite fight without a winner is lost": toCodePattern("(@battle.enemies)&&!@battle.elite?"),
  "what a trainer changes at night": toCodePattern(
    '@step?.atNight&&@game.DAYTIME?.phase().key==="night"?{...@step,...@step.atNight}:@step',
  ),
  "how a stalemate in the Candy Factory is judged": toCodePattern(
    "@share(@game.teamMons(),@getAdventure().tower?@settings.TEAM_SIZE:0)>",
    { game: LITTLE_CODE },
  ),
};
