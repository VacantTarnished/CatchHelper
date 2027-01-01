import { toCodePattern } from "../gameCode/codePattern.ts";
import { COPYING_POKEMON, THAWING_TYPE } from "./fightRules.ts";

/** Room for code between two parts of a formula that doesn't matter for it. */
const LITTLE_CODE: RegExp = /.{0,120}/;
const SOME_CODE: RegExp = /.{0,400}/;

/** How a fight goes, turn by turn. Checked in the same way as `FORMULAS`. */
export const FIGHT_FORMULAS: Readonly<Record<string, RegExp>> = {
  // --- An attack ---
  "the damage of a hit": toCodePattern(
    "@type==null?1:(@ownTypes.includes(@type)?1.5:1)*@getWeather()(@type),@base=@levelFactor*@power*@attack/@defense/50+2;" +
      "return Math.max(1,Math.floor(@base*@bonus*@effect*@gap*(@critical?@settings.CRIT_MULT:1)*@luck))",
  ),
  "the luck of a hit": toCodePattern(
    "@result.crit=@drawNumber()<@settings.CRIT_CHANCE,@result.damage=" +
      "@hit(@attacker,@target,@move,@result.eff,@result.crit,.85+@drawNumber()*.15)",
  ),
  "the sure hit after a miss": toCodePattern(
    "if(@owner&&@sure.has(@owner))@sure.delete(@owner);" +
      "else if(@drawNumber()*100>@move.acc)return @owner&&@sure.add(@owner),@result.miss=!0,@result;",
  ),
  "the accuracy of a move": toCodePattern(
    "@power<=0?@game.MOVES[@move]?.acc||100:100-(100-@lowest)*Math.min(1,Math.max(0,@power-@weak)/(@strong-@weak))",
  ),
  "how many hits there are": toCodePattern(
    'let @count=2;if(@hits==="2-5")for(let @left=@drawNumber(),@place=0;' +
      "@place<@settings.MULTI_HIT_ODDS.length&&(@left-=@settings.MULTI_HIT_ODDS[@place])>0;@place++)@count=@place+3;",
  ),
  "the lowest power of a move": toCodePattern(
    '.MULTI_HIT[@move]==="2-5"?2*(@game.MOVES[@move]?.power||0):@getPower(@move)',
  ),
  "the damage of an opponent's hit": toCodePattern("@hit.d=Math.max(1,Math.round(@hit.d*@factor))"),
  "how an attack is chosen": toCodePattern(
    "@accuracy/100*(@ownTypes.includes(@type)?1.5:1)*@getWeather(@type);let @sum=0;" +
      "for(const{d:@target,types:@types,def:@defense,spd:@specialDefense}of @targets)" +
      "@sum+=(@levelFactor*@power*@getFactor(@key,@pokemon,@target)*@attack/(@physical?@defense:@specialDefense)/50+2)*" +
      "@factor*@getEffect(@type,@types);" +
      "@sum>@best&&(@best=@sum,@chosen=@key)",
  ),
  "the attack that surely ends it": toCodePattern(
    "if(@best&&!(@attack.acc>@best.acc||@attack.acc===@best.acc&&@attack.pow>@best.pow))continue;" +
      "const @effect=@getEffect(@attack.type,@types);if(@effect===0)continue;" +
      "const @hit=@calculate(@attack.phys,@attack.type,@attack.low*@getFactor(@attack.key,@pokemon,@target),@effect,!1,.85);" +
      "(@own?@hit:Math.max(1,Math.round(@hit*@factor)))<@hitPoints||(@best=@attack)",
  ),
  // --- Moves whose power depends on conditions or HP ---
  "the power of a move that a condition doubles": toCodePattern(
    "const @rule=@settings.POWER_IF[@key];return!@rule||!(@rule.foe?@rule.foe.includes(@target.status):" +
      "@rule.self?@rule.self.includes(@attacker.status):@game.curHp(@target)*2<=@game.maxHp(@target))?1:" +
      '@rule.fullAtk?2/@weaken(@attacker,"atk"):2}',
  ),
  "the power of a move that goes by HP": toCodePattern(
    "const @power=@game.movePower(@key);if(@rule.low){const @parts=Math.floor(48*@getShare(@attacker));" +
      "return @rule.low.find(([@most])=>@parts<=@most)[1]/@power}" +
      "return Math.max(1/@power,@getShare(@rule.foe?@target:@attacker))",
  ),
  "the power by which such a move is chosen": toCodePattern(
    "=(@key,@attacker,@target)=>@settings.POWER_IF[@key]?.cure?1:@getFactor(@key,@attacker,@target);",
  ),
  "the move that ends a condition": toCodePattern(
    "!@rule?.cure||!@hit.damage||!@rule.foe.includes(@target.status)||@game.curHp(@target)<=0||" +
      "(@hit.cured=@target.status,delete @target.bit,@endCondition(@target,@hit.cured))",
  ),
  "the attacks that count": toCodePattern(
    "if(@level>@pokemon.level||@settings.MOVE_BLACKLIST.includes(@key))continue;" +
      "const @move=@game.MOVES[@key],@power=@move?@getPower(@key,@pokemon):0;@power>0&&@attacks.push(",
  ),
  Struggle: toCodePattern('acc:@game.moveAcc("struggle"),typeless:!0}'),
  // --- Conditions ---
  "when a status move is used": toCodePattern(
    "@status=!@sure&&@getStatusMove(@pokemon,@target);if(@status&&(@drawNumber()<@settings.STATUS_MOVE_CHANCE||@chosen.typeless)){",
    { chosen: LITTLE_CODE },
  ),
  "the status move that is used": toCodePattern(
    "@states().canGet(@target,@effect[0])&&@getEffect(@game.MOVES[@move].type,@types,!0)!==0&&(@found={key:@move," +
      "status:@effect[0],chance:Math.min(@game.MOVES[@move].acc||@effect[1],@states().capOf(@move))})",
  ),
  "how often a status move works": toCodePattern(
    "@drawNumber()*100>=@move.chance*@resist(@target,@battle,@move.status)?@result.miss=!0:",
  ),
  "the effect of an attack": toCodePattern(
    "@effect&&@drawNumber()*100<@effect.chance*@resist(@target,@battle,@effect.status)&&@states().canGet(@target,@effect.status)&&",
  ),
  "what fire does to a frozen Pokémon": toCodePattern(
    `@target.status==="freeze"&&@result.move.type==="${THAWING_TYPE}"&&(`,
  ),
  "the kinds of chances": toCodePattern(
    "@signature.has(@move)?@chances.signature:@game.MOVES?.[@move]?.power?@chances.damaging:@chances.status",
  ),
  "the move with one of several conditions": toCodePattern(
    '==="tri"?["burn","paralysis","freeze"][Math.floor(@game.Game.random()*3)]:',
  ),
  "who can get a condition": toCodePattern(
    'return @condition==="confusion"?!@pokemon.confused:' +
      '@pokemon.status||(@condition==="sleep"||@condition==="freeze")&&@pokemon.lockCd>0?!1:!@immune[@condition].some(',
  ),
  "how long sleep and confusion last": toCodePattern(
    'if(@condition==="confusion"){@pokemon.confused=2+Math.floor(@game.Game.random()*4);return}' +
      "@pokemon.status=@condition,delete @pokemon.lost,delete @pokemon.bit,delete @pokemon.stCap," +
      '@condition==="sleep"&&(@pokemon.sleep=1+Math.floor(@game.Game.random()*3))',
  ),
  "how repeated conditions get less likely": toCodePattern(
    "Math.max(@settings.STATUS_RESIST.FLOOR,@settings.STATUS_RESIST.STEP**@count)",
  ),
  "how an Elite boss resists": toCodePattern(
    "(@target,@battle,@condition)=>(@target?.elite?@settings.ELITE.RESIST[@target.elite]??1:1)*",
  ),
  "how long a condition lasts on a boss": toCodePattern(
    '@condition==="sleep"&&(@boss.sleep=1+Math.floor(@drawNumber()*@turns))',
  ),
  "the turn of a sleeping boss": toCodePattern(
    'if(@lost<Math.min(@settings.BOSS_STATUS.LOCK_MAX,@boss.stCap??1/0)&&(@condition==="sleep"?@lost<@boss.sleep:' +
      "@drawNumber()>=@settings.THAW_CHANCE))return @boss.lost=@lost+1,",
  ),
  "the turn of a sleeping Pokémon": toCodePattern("if(@pokemon.sleep>0)return @pokemon.sleep--,"),
  "the turn of a paralyzed Pokémon": toCodePattern(
    '@pokemon.status==="paralysis"&&(@pokemon.bit=(@pokemon.bit||0)+1,@drawNumber()<@settings.FULL_PARA_CHANCE)',
  ),
  "the turn of a confused Pokémon": toCodePattern(
    "if(--@pokemon.confused<=0)delete @pokemon.confused,@events;else if(@drawNumber()<@settings.CONFUSION_SELF_HIT){",
    { events: LITTLE_CODE },
  ),
  "how a confused Pokémon hurts itself": toCodePattern(
    "Math.max(1,Math.floor((2*@game.lvl(@pokemon)/5+2)*40*@stats.atk/@stats.def/50+2))",
  ),
  "how long a boss is safe from sleep": toCodePattern(
    '@boss.rageMax!=null&&@condition!=="paralysis"&&(@boss.lockCd=@settings.BOSS_STATUS.LOCK_CD+1)',
  ),
  "what burn and poison take": toCodePattern(
    "Math.max(1,Math.floor(@game.maxHp(@pokemon)/(@isBoss?@getDivisor(@pokemon):8)))",
  ),
  // --- The round ---
  "who acts first": toCodePattern('@game.statsOf(@pokemon).spe*(@pokemon.status==="paralysis"?.25:1)'),
  "equally fast Pokémon": toCodePattern("(@one,@other)=>@other.spe-@one.spe||@drawNumber()-.5"),
  "whom an own Pokémon attacks": toCodePattern(
    "Math.max(0,@move.power)*@getFactor(@move.key,@pokemon,@target)*(@move.typeless?1:@getEffect(@move.type,@types))" +
      "/Math.max(1,@target.hp)*(.95+@drawNumber()*.1)",
  ),
  "when a fight ends without a winner": toCodePattern(
    "++@battle.calm>@settings.STALL_ROUNDS||@battle.turn>@settings.MAX_ROUNDS",
  ),
  "how a Pokémon does against another": toCodePattern("return @hit>0?Math.max(1,@hitPoints/@hit):1e3}"),
  "how a Pokémon does against several": toCodePattern(
    "return Math.log2(@dealt/@taken)-(@weakness>=4?@malus[4]:@weakness>=2?@malus[2]:0)",
  ),
  "what a weakness costs against several": toCodePattern("={4:1.5,2:.5}"),
  "who stays in the fight": toCodePattern("(@inFight.includes(@pokemon.uid)?.1:0)"),
  "how many fight at once": toCodePattern(
    'return @kind==="static"?@settings.TEAM_SIZE:@isDouble&&@count>=2?2:@kind==="trainer"&&@count>=3&&' +
      "@settings.TRIPLE?.REGIONS?.includes(@region)&&@drawNumber()<@settings.TRIPLE.CHANCE?3:" +
      '@kind==="trainer"&&@count>=2&&@drawNumber()<@settings.DOUBLE_CHANCE?2:1',
  ),
  "the Pokémon that copies another": toCodePattern(`const @copying=${COPYING_POKEMON},@weaken=(@pokemon,@stat)=>{`),
  // --- Bosses ---
  "the HP of a boss": toCodePattern(
    "@battle.slots>=@settings.TEAM_SIZE?1+@settings.ENEMY_HP_PER_ALLY*(@settings.TEAM_SIZE-1):1",
  ),
  "the rage of a boss": toCodePattern(
    "@living=@settings.LEGEND_ZONE.RAGE_TEAM" +
      "?Math.max(1,Math.min(@settings.TEAM_SIZE,@getLiving(@battle).length)):@settings.TEAM_SIZE;" +
      "@boss.rage=Math.min(@boss.rageMax,@boss.rage+@settings.TEAM_SIZE/@living)",
  ),
  // The boss counts by it whose hits make it angrier.
  "who is still standing": toCodePattern(
    "=@battle=>@battle.allies.map(@id=>@game.getMon(@id)).filter(@ally=>@ally&&@game.curHp(@ally)>0&&",
  ),
  "how a boss answers": toCodePattern(
    "@isFull?@burst&&!@isImmune?@getMove(@boss,@target,@burst):@getBest(@boss,@isImmune?@target:@targets):" +
      "@zone.counter||!@battle.zone?@getMove(@boss,@target,@zone.counter):@getMiddle(@boss,@target)",
  ),
  "how hard a boss answers": toCodePattern("(@settings.ENEMY_DAMAGE.static??1)*(@battle.power||1)*@share"),
  "the counter in a zone": toCodePattern("=@moves[@moves.length-1>>1],"),
  "the counter elsewhere": toCodePattern(
    "@others=@moves.filter(@move=>!@ownTypes.includes(@game.MOVES[@move].type)),@chosen=(@others.length?@others:@moves).sort(",
  ),
  "how a strong team makes a boss stronger": toCodePattern(
    "@pokemon.shiny?1:Math.max(1,Math.min(@pokemon.level,@settings.MAX_LEVEL)/@settings.MAX_LEVEL*" +
      "@settings.UNDERGROUND.RANK_STAT**@game.rankOf(@pokemon))",
  ),
  "the strength of a boss in a zone": toCodePattern(
    "({power:(@knobs.power??@settings.LEGEND_ZONE.POWER)*@aura**2,hpPower:(@knobs.hp??@settings.LEGEND_ZONE.HP)*@aura})",
  ),
  "the strength of a chapter's Mega Raid": toCodePattern("power:@knobs.power*@aura**2,hpPower:@knobs.hp*@aura"),
  "what a chapter's Mega Raid sets for its boss": toCodePattern(
    "({power:@find(@key)?.power??@settings().POWER,hp:@find(@key)?.hp??@settings().HP})",
  ),
  "the place of a chapter's Mega Raid": toCodePattern(
    "{mch:@raid.key,zone:@raid.at[0],id:@id,boss:@raid.mega,region:@raid.reg,weather:@raid.when}",
  ),
  "the level of a chapter's Mega Raid": toCodePattern("()=>@game.Roaming?.level?.()??@game.CONFIG.MAX_LEVEL"),
  "the level of a roaming Pokémon": toCodePattern(
    "level:()=>Math.min(@game.CONFIG.MAX_LEVEL,Math.max(@settings().MIN_LEVEL,",
  ),
  "the strength of an Elite boss": toCodePattern(
    "[@hitPoints,@power]=(@factors[@form]||@factors[@place]||@factors[@zone.chromaOf])?.[@tier-1]||[1,1]," +
      "[@shinyHitPoints,@shinyPower]=@shiny&&(@shinyFactors[@form]||@shinyFactors[@place]||@shinyFactors[@zone.chromaOf])||[1,1];" +
      "return{hp:@own.hp??@elite.BASE.hp*@hitPoints*@shinyHitPoints*@elite.HP[@tier]*(@zone.wb?@worldBossHitPoints:1)," +
      "power:@own.power??@elite.BASE.power*@power*@shinyPower*@elite.POWER[@tier]*(@zone.wb?@worldBossPower:1)}",
    { worldBossHitPoints: LITTLE_CODE, worldBossPower: LITTLE_CODE },
  ),
  "the stats of a shiny opponent": toCodePattern(":@pokemon.sb>=0?@pokemon.sb/100:@settings.SHINY_STAT_BONUS||0:0"),
  "the stats of a shiny Elite boss": toCodePattern("@boss.sb=@settings.ELITE.CHROMA.STAT*100,"),
  "how strong the boss is that a Legendary Mega Raid lets the player catch": toCodePattern(
    "const @catching=@tier===7;if(@catching&&(@tier=1),@tier===6?@conditions)return!1;@shiny&&(@tier=5),",
    { conditions: SOME_CODE },
  ),
  "the strength of a boss in a shiny raid": toCodePattern(
    "@share=@raid.BOSS.BST_REF/@statTotal,@adjustment=@raid.BOSS.ADJ?.[@boss.id]??1;",
  ),
  "how the strength of a boss in a shiny raid grows": toCodePattern(
    "hpPower:@raid.BOSS.HP*@share**@raid.BOSS.HP_EXP*@adjustment,power:@raid.BOSS.POWER*@share**@raid.BOSS.POWER_EXP*@adjustment",
  ),
  "the weather in a shiny raid": toCodePattern(
    "@place.weatherDamage={...@game.CONFIG.WEATHER.TYPES[@weather].damage};" +
      "for(const @type of @types)@place.weatherDamage[@type]=(@place.weatherDamage[@type]||1)*@raid.WEATHER_BOOST",
  ),
  "who helps in a shiny raid": toCodePattern(
    "=@lastId=>@game.POKEDEX.filter(@pokemon=>@pokemon.id<=@lastId&&!@pokemon.legendary&&!@pokemon.mythical&&!@pokemon.baby&&" +
      "(@game.EVOLUTIONS[@pokemon.id]||[]).every(@way=>@way.to>@lastId))",
  ),
  "how well those who help are chosen": toCodePattern("()=>@bestFirst[Math.floor(Math.random()**2*@bestFirst.length)]"),
  "the HP boost": toCodePattern("()=>@save.adv?.zone&&!@save.adv.zone.mch?1:@settings.HP_BOOST"),
  "the ranks that count in Elite": toCodePattern(
    "@tier&&@rank>@tier?@tier+(@rank-@tier)*(@settings.ELITE?.OVER||0):@rank",
  ),
};
