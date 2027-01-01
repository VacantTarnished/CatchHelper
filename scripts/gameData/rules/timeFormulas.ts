import { toCodePattern } from "../gameCode/codePattern.ts";

/** How long the game shows what happens in a fight, with the numbers of `FIGHT_TIMES`. Checked in the same way as `FORMULAS`. */
export const TIME_FORMULAS: Readonly<Record<string, RegExp>> = {
  // --- The pace ---
  "the pace of the game": toCodePattern(
    "=@speed=>@settings.SPEED_PACE?.[@speed]??@speed;function @getPace(@run=@getRun()){const @chosen=+@run?.speed||1;" +
      "return @toPace(@local||@settings.SPEEDS.includes(@chosen)?Math.max(1,@chosen):" +
      "Math.max(1,...@settings.SPEEDS.filter(@other=>@other<=@chosen)))}",
  ),
  "how the pace shortens a wait": toCodePattern("=()=>@run.speed(),@wait=@time=>@pause(@time/@getPace()),"),
  "the wait after a turn": toCodePattern("await @wait(@settings.STEP_MS*.5/@getPace());"),

  // --- What an attack does ---
  "when the animation of an attack ends": toCodePattern(
    "@state.impact=()=>{@callback?.(),@finish()};const @animation={t:0,fn:@time=>{const @running=@draw(@time);" +
      "return @running||(@state.impact=null,@finish()),@running}};",
  ),
  "the pace of an animation": toCodePattern("=(@options.speed||1)*(1-.6*@isElsewhere()),"),
  "how a move without damage flies": toCodePattern('{duration:320/@getPace(),easing:"ease-in"}).finished'),
  "how long a hit is shown": toCodePattern(
    "@pokemon.inflict&&await @showCondition(@pokemon),await @wait(@settings.STEP_MS*.4)}",
  ),
  "how long the line about a hit is shown": toCodePattern(
    '@lines.length&&!@event.zone&&(@write(@lines.join(" ")),await @wait(450))',
  ),
  "how long several hits are shown": toCodePattern("&&(await @wait(@settings.MULTI_HIT_GAP_MS),"),
  "how long a miss is shown": toCodePattern(
    '"miss"),@event.zone||@write(@translate("{foe} rate son attaque !",{foe:@name})),await @wait(400);return}',
  ),
  "how long a failed move is shown": toCodePattern(
    '"miss"),@event.zone||@write(@translate("Mais cela échoue !")),await @wait(400);return}',
  ),
  "the targets of a strike against everyone": toCodePattern("=@time=>@wait(@event.zone&&!@event.zoneLast?0:@time);"),

  // --- Conditions and fainting ---
  "how long a new condition is shown": toCodePattern(
    ',@side,@event.inflict,"got",0,@giver),@redraw(),await @wait(500)}',
  ),
  "how long a condition is shown": toCodePattern('await @wait(@event.what==="stuck"||@event.what==="block"?600:450)}'),
  "how a fainted opponent leaves": toCodePattern(
    '(await @wait(250),await @callBack(@picture,@getEdge()),@picture.classList.add("fainted")):await @wait(450);break}',
  ),
  "how a fainted Pokémon of the player is shown": toCodePattern(
    '(@picture.classList.add("fainted"),await @wait(450)):await @wait(400);break}',
  ),

  // --- Rage ---
  "how long the rage of a boss is announced": toCodePattern(
    'déchaîne sa puissance !",{mon:@escape(@species.name)}),900,"defeat");break}',
  ),
  "how long a banner is shown": toCodePattern(
    '{duration:300,easing:"ease-out"}).finished,await @pause(Math.max(@time/@getPace(),@least)),' +
      'await @banner.animate([{opacity:1},{opacity:0,transform:"translate(-50%,-60%) scale(.95)"}],200).finished',
  ),
  "how a boss gathers its strength": toCodePattern('{duration:380/@pace,easing:"ease-in-out"}).finished;const @flash='),
  "how the strike of a boss spreads": toCodePattern(
    '{duration:650/@pace,easing:"cubic-bezier(.2,.7,.4,1)"}).finished,',
  ),
  "how long the world boss takes for another form": toCodePattern(
    "=760,@brightest=860,@changed=960,@fading=720,@whole=2250,",
  ),
  "how long the new form of the world boss is shown": toCodePattern(
    'de type {type} !",{name:`<b>${@escape(@data.DEX[493].name)}</b>`,type:@escape(@translate(@game.TYPES[@form].fr))})),' +
      'await @wait(300);break}case"status":',
  ),

  // --- Calling back and sending ---
  "how the ball flies to a Pokémon": toCodePattern(
    '{duration:380/@getPace(),easing:"linear",fill:"forwards"}).finished;for(const @part of @findAll(".mini-hp, .mini-lv",@pokemon))',
  ),
  "how the ball catches a Pokémon": toCodePattern(
    '{duration:140/@getPace(),easing:"ease-out",fill:"forwards"}).finished]);',
  ),
  "how the ball opens": toCodePattern(
    '{duration:320/@getPace(),fill:"forwards"}),await @wait(200),@ball.classList.add("open")',
  ),
  "how the ball takes a Pokémon in": toCodePattern(
    '{duration:560/@getPace(),fill:"forwards"}).finished,@ball.classList.remove("open")',
  ),
  "how the ball flies back": toCodePattern(
    '{duration:160/@getPace(),easing:"ease-out",fill:"forwards"}).finished,@target){',
  ),
  "how long the ball flies back": toCodePattern(
    '{duration:340/@getPace(),easing:"linear",fill:"forwards"}).finished}else await ',
  ),
  "how a thrown ball flies": toCodePattern('{duration:420/@getPace(),easing:"ease-in"}).finished,await @ball.animate('),
  "how a thrown ball opens": toCodePattern('{duration:90/@getPace(),fill:"forwards"}).finished,@ball.remove(),'),
  "how a Pokémon comes out of its ball": toCodePattern("{const @time=220/@getPace();"),
  "how long a Pokémon waits in its ball": toCodePattern(
    '.style.opacity=0,await @pause(@time*.8),@picture.style.opacity=""}',
  ),
  "how a Pokémon grows out of its ball": toCodePattern(
    'filter:"none"}],{duration:380/@getPace(),easing:"ease-out"}).finished}async function ',
  ),
  "how long a sent opponent is shown": toCodePattern(
    "await @appear(@view,@getEdge(),@event.mon.shiny),await @wait(200);return}",
  ),
  "how long a sent Pokémon of the player is shown": toCodePattern(
    ".style.opacity=0,await @appear(@view,@getPlace(@pokemon.uid),@pokemon.shiny),await @wait(200)}",
  ),

  // --- The beginning of a fight and the league ---
  "how one scene follows another": toCodePattern(
    "try{await @curtain.run(0,1,420/@getPace()),@game.Sfx.thud(1),@change(),await @wait(180),await @curtain.run(1,0,420/@getPace())}",
  ),
  "how a boss appears": toCodePattern(
    '{transform:"translateY(0) scale(1)"}],{duration:420/@getPace(),easing:"ease-out"}).finished))}',
  ),
  "how a whole team is sent": toCodePattern("await @wait(@place*160),"),
  "how a fight against a boss begins": toCodePattern(
    `@slots>2&&(await @wait(300),@write(@translate("En avant, toute l'équipe !"))),await @send(@pokemon)`,
  ),
  "the pause before a fight": toCodePattern("await @send(@pokemon)}await @wait(400);break}"),
  "how a champion's fight begins": toCodePattern(",await @curtain.run(0,1,560/@getPace()),"),
  "how long a champion's picture is shown": toCodePattern("await @wait(1200),@text.animate("),
  "how long both faces are shown": toCodePattern("await @wait(@champion?1100:750),"),
  "how a trainer comes": toCodePattern(
    '{duration:520/@getPace(),easing:"cubic-bezier(.2,.8,.3,1)"}).finished}async function ',
  ),
  "how a trainer leaves": toCodePattern('{duration:380/@getPace(),easing:"ease-in",fill:"forwards"}).finished,'),
  "how a trainer throws the first ball": toCodePattern(
    '{duration:420/@getPace(),easing:"ease-out"}),await @wait(150);const ',
  ),
  "the pause after a trainer's first ball": toCodePattern(")),await @wait(250),await @leave()}"),
  "how a beaten trainer is shown": toCodePattern('</small>`:""}`,900,@event.kind)'),
  "how the team waits for the next fight": toCodePattern(
    '{duration:520/@getPace(),easing:"cubic-bezier(.2,.8,.3,1)"}),await @wait(400)}',
  ),
  "how the balls fall into the healing machine": toCodePattern(
    'await @wait(@scale(@place*70+Math.random()*160)),@ball.style.opacity="";const @time=@scale(620+Math.random()*140);',
  ),
  "how long the healing machine works": toCodePattern("{duration:@scale(520),delay:@scale(@place*60),iterations:2,"),
  "how long the healed team is shown": toCodePattern(
    "await @wait(1100),await @view.animate([{opacity:1},{opacity:0}],{duration:@scale(300),",
  ),
};
