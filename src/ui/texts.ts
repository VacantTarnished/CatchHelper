import type { Translations } from "./model/types/translations";

export const APP_NAME: string = "CatchHelper";

/** In the words that the game itself uses for teams and for what it recommends. */
export const RECOMMENDED_TEAM_HEADING: Translations = {
  fr: "Équipe conseillée",
  en: "Recommended team",
  es: "Equipo recomendado",
  de: "Empfohlenes Team",
  "zh-Hans": "推荐队伍",
  "zh-Hant": "推薦隊伍",
  ko: "추천 팀",
  ja: "おすすめのチーム",
};

/** How often the recommended team wins. Beside the heading above that team. */
export const SUCCESS_LINE: Translations = {
  fr: "Réussite\u00a0: {chance}",
  en: "Success: {chance}",
  es: "Éxito: {chance}",
  de: "Erfolg: {chance}",
  "zh-Hans": "成功率：{chance}",
  "zh-Hant": "成功率：{chance}",
  ko: "성공률: {chance}",
  ja: "成功率：{chance}",
};

export const ABOUT_PERCENT: Translations = {
  fr: "~{percent}\u00a0%",
  en: "~{percent}%",
  es: "~{percent}\u00a0%",
  de: "~{percent}\u00a0%",
  "zh-Hans": "约{percent}%",
  "zh-Hant": "約{percent}%",
  ko: "약\u00a0{percent}%",
  ja: "約{percent}%",
};

export const MORE_THAN_PERCENT: Translations = {
  fr: ">\u00a0{percent}\u00a0%",
  en: ">\u00a0{percent}%",
  es: ">\u00a0{percent}\u00a0%",
  de: ">\u00a0{percent}\u00a0%",
  "zh-Hans": ">\u00a0{percent}%",
  "zh-Hant": ">\u00a0{percent}%",
  ko: ">\u00a0{percent}%",
  ja: ">\u00a0{percent}%",
};

export const LESS_THAN_PERCENT: Translations = {
  fr: "<\u00a0{percent}\u00a0%",
  en: "<\u00a0{percent}%",
  es: "<\u00a0{percent}\u00a0%",
  de: "<\u00a0{percent}\u00a0%",
  "zh-Hans": "<\u00a0{percent}%",
  "zh-Hant": "<\u00a0{percent}%",
  ko: "<\u00a0{percent}%",
  ja: "<\u00a0{percent}%",
};

/** For less than a minute. */
export const ABOUT_SECONDS: Translations = {
  fr: "~{seconds}\u00a0s",
  en: "~{seconds}\u00a0s",
  es: "~{seconds}\u00a0s",
  de: "~{seconds}\u00a0Sek.",
  "zh-Hans": "约{seconds}秒",
  "zh-Hant": "約{seconds}秒",
  ko: "약\u00a0{seconds}초",
  ja: "約{seconds}秒",
};

/** The seconds always have two digits. */
export const ABOUT_MINUTES: Translations = {
  fr: "~{minutes}:{seconds}\u00a0min",
  en: "~{minutes}:{seconds}\u00a0min",
  es: "~{minutes}:{seconds}\u00a0min",
  de: "~{minutes}:{seconds}\u00a0Min.",
  "zh-Hans": "约{minutes}分{seconds}秒",
  "zh-Hant": "約{minutes}分{seconds}秒",
  ko: "약\u00a0{minutes}분\u00a0{seconds}초",
  ja: "約{minutes}分{seconds}秒",
};

/** For how strong the boss is that a team reaches, in the game's own words such as "Rank V". */
export const ABOUT_STRENGTH: Translations = {
  fr: "~\u00a0{strength}",
  en: "~\u00a0{strength}",
  es: "~\u00a0{strength}",
  de: "~\u00a0{strength}",
  "zh-Hans": "{strength}左右",
  "zh-Hant": "{strength}左右",
  ko: "{strength}\u00a0정도",
  ja: "{strength}前後",
};

/** The game's own word, which its data doesn't hold on its own. Only a screen reader says it. */
export const SHINY: Translations = {
  fr: "Chromatique",
  en: "Shiny",
  es: "Variocolor",
  de: "Schillernd",
  "zh-Hans": "异色",
  "zh-Hant": "異色",
  ko: "색이 다른",
  ja: "色違い",
};

/** Above the way to raise a Pokémon, on its card. */
export const LEVELING_HEADING: Translations = {
  fr: "Meilleur moyen d'atteindre le {level}",
  en: "Best way to {level}",
  es: "Mejor forma de llegar al {level}",
  de: "Bester Weg zu {level}",
  "zh-Hans": "升到{level}的最佳方法",
  "zh-Hant": "升到{level}的最佳方法",
  ko: "{level}까지 올리는 가장 좋은 방법",
  ja: "{level}までのいちばんいい上げ方",
};

/** Beside the candies that the player has to buy. */
export const MISSING_CANDIES: Translations = {
  fr: "Manque",
  en: "Missing",
  es: "Faltan",
  de: "Fehlt",
  "zh-Hans": "还缺",
  "zh-Hant": "還缺",
  ko: "부족",
  ja: "不足",
};

/** Below the candies that the player has to buy: others that would do as well. */
export const OTHER_MISSING_CANDIES: Translations = {
  fr: "ou {candies}",
  en: "or {candies}",
  es: "o {candies}",
  de: "oder {candies}",
  "zh-Hans": "或{candies}",
  "zh-Hant": "或{candies}",
  ko: "또는 {candies}",
  ja: "または{candies}",
};

/** Beside the way through the day care. */
export const WITHOUT_CANDY: Translations = {
  fr: "Sans bonbon",
  en: "Without candy",
  es: "Sin caramelos",
  de: "Ohne Bonbons",
  "zh-Hans": "不用糖果",
  "zh-Hant": "不用糖果",
  ko: "사탕 없이",
  ja: "アメなし",
};

/** The player owns a shiny one that evolves from or into the same Pokémon. */
export const DAY_CARE_WITH_SHINY: Translations = {
  fr: "{dayCare} avec un chromatique de sa famille",
  en: "{dayCare} with a shiny of its family",
  es: "{dayCare} con un variocolor de su familia",
  de: "{dayCare} mit einem Schillernden seiner Familie",
  "zh-Hans": "把同家族的异色宝可梦放进{dayCare}",
  "zh-Hant": "把同家族的異色寶可夢放進{dayCare}",
  ko: "같은 가족의 색이 다른 포켓몬을 {dayCare}에 맡기기",
  ja: "同じ進化系統の色違いを{dayCare}に預ける",
};

/** Below the button for a higher rank, for a Pokémon without one that can still evolve. */
export const LOSES_EVOLUTION_WARNING: Translations = {
  fr: "Il peut encore évoluer. Avec un rang, il ne le pourra plus jamais.",
  en: "It can still evolve. With a rank it never can again.",
  es: "Todavía puede evolucionar. Con un rango ya no podrá hacerlo nunca.",
  de: "Es kann sich noch entwickeln. Mit einem Rang kann es das nie wieder.",
  "zh-Hans": "它还能进化。提升等阶后就再也不能进化了。",
  "zh-Hant": "牠還能進化。提升等階後就再也不能進化了。",
  ko: "아직 진화할 수 있어. 랭크를 올리면 다시는 진화할 수 없어.",
  ja: "まだ進化できる。ランクを上げると、もう二度と進化できない。",
};

/** Stands where the team will be, for a search that takes a while. */
export const SEARCHING_SENTENCE: Translations = {
  fr: "Recherche de la meilleure équipe…",
  en: "Searching for the best team…",
  es: "Buscando el mejor equipo…",
  de: "Das beste Team wird gesucht…",
  "zh-Hans": "正在寻找最佳队伍…",
  "zh-Hant": "正在尋找最佳隊伍…",
  ko: "가장 좋은 팀을 찾는 중…",
  ja: "いちばんいいチームを探し中…",
};

/** Above the attacks to switch. The game calls its list of them so, where the player switches them. */
export const MOVES_HEADING: Translations = {
  fr: "Attaques",
  en: "Moves",
  es: "Movimientos",
  de: "Attacken",
  "zh-Hans": "招式",
  "zh-Hant": "招式",
  ko: "기술",
  ja: "わざ",
};

/** For a Pokémon that fights best when it has nothing else. */
export const LEAVE_ON_SENTENCE: Translations = {
  fr: "{name}\u00a0: ne garder que {moves}",
  en: "{name}: leave only {moves} on",
  es: "{name}: dejar solo {moves}",
  de: "{name}: nur {moves} anlassen",
  "zh-Hans": "{name}：只保留{moves}",
  "zh-Hant": "{name}：只保留{moves}",
  ko: "{name}: {moves}만 켜 두기",
  ja: "{name}：{moves}だけオンにする",
};

/** For one attack that the player has switched off. */
export const SWITCH_ON_SENTENCE: Translations = {
  fr: "{name}\u00a0: réactiver {moves}",
  en: "{name}: switch {moves} back on",
  es: "{name}: volver a activar {moves}",
  de: "{name}: {moves} wieder einschalten",
  "zh-Hans": "{name}：重新开启{moves}",
  "zh-Hant": "{name}：重新開啟{moves}",
  ko: "{name}: {moves} 다시 켜기",
  ja: "{name}：{moves}をオンに戻す",
};

/** For several. */
export const SWITCH_ALL_ON_SENTENCE: Translations = {
  fr: "{name}\u00a0: réactiver toutes les attaques",
  en: "{name}: switch all moves back on",
  es: "{name}: volver a activar todos los movimientos",
  de: "{name}: alle Attacken wieder einschalten",
  "zh-Hans": "{name}：重新开启所有招式",
  "zh-Hant": "{name}：重新開啟所有招式",
  ko: "{name}: 모든 기술 다시 켜기",
  ja: "{name}：すべてのわざをオンに戻す",
};

/** Above the Pokémon that would help the team most with a higher level or rank. */
export const IMPROVEMENTS_HEADING: Translations = {
  fr: "Pokémon à améliorer en priorité",
  en: "Recommended Pokémon to improve",
  es: "Pokémon que conviene mejorar",
  de: "Empfohlene Pokémon zum Verbessern",
  "zh-Hans": "推荐培养的宝可梦",
  "zh-Hant": "推薦培養的寶可夢",
  ko: "강화 추천 포켓몬",
  ja: "強化におすすめのポケモン",
};

/** The same, where they are meant for a higher tier than the one that is open. The game has a name for each tier, such as "Elite V". */
export const IMPROVEMENTS_FOR_TIER_HEADING: Translations = {
  fr: "Pokémon à améliorer en priorité pour Élite\u00a0{tier}",
  en: "Recommended Pokémon to improve for Elite\u00a0{tier}",
  es: "Pokémon que conviene mejorar para Élite\u00a0{tier}",
  de: "Empfohlene Pokémon zum Verbessern für Elite\u00a0{tier}",
  "zh-Hans": "精英{tier}推荐培养的宝可梦",
  "zh-Hant": "菁英{tier}推薦培養的寶可夢",
  ko: "엘리트\u00a0{tier} 강화 추천 포켓몬",
  ja: "エリート{tier}に向けた強化におすすめのポケモン",
};

/** Between two short things in a row, such as a level and a rank. */
export const SEPARATOR: Translations = {
  fr: ", ",
  en: ", ",
  es: ", ",
  de: ", ",
  "zh-Hans": "，",
  "zh-Hant": "，",
  ko: ", ",
  ja: "、",
};

/** Stands where those Pokémon will be, for a search that takes a while. */
export const SEARCHING_IMPROVEMENTS_SENTENCE: Translations = {
  fr: "Recherche de Pokémon à améliorer…",
  en: "Searching for Pokémon to improve…",
  es: "Buscando Pokémon que mejorar…",
  de: "Pokémon zum Verbessern werden gesucht…",
  "zh-Hans": "正在寻找值得培养的宝可梦…",
  "zh-Hant": "正在尋找值得培養的寶可夢…",
  ko: "강화할 포켓몬을 찾는 중…",
  ja: "強化するポケモンを探し中…",
};

/** For a slot of the Underground from which an expedition could still leave. */
export const TOO_FEW_POKEMON_SENTENCE: Translations = {
  fr: "Pas assez de Pokémon libres pour une autre équipe aujourd'hui.",
  en: "Not enough free Pokémon for another team today.",
  es: "Hoy no quedan suficientes Pokémon libres para otro equipo.",
  de: "Heute sind nicht genug Pokémon für ein weiteres Team frei.",
  "zh-Hans": "今天剩下的宝可梦不够再组一支队伍。",
  "zh-Hant": "今天剩下的寶可夢不夠再組一支隊伍。",
  ko: "오늘은 팀을 하나 더 만들 만큼 포켓몬이 남아 있지 않아.",
  ja: "今日はもう1チーム作れるほどポケモンが残っていない。",
};

export const UNREADABLE_SENTENCE: Translations = {
  fr: "CatchHelper n'arrive pas à lire le jeu pour le moment.",
  en: "CatchHelper can't read the game right now.",
  es: "CatchHelper no puede leer el juego en este momento.",
  de: "CatchHelper kann das Spiel gerade nicht lesen.",
  "zh-Hans": "CatchHelper 暂时无法读取游戏。",
  "zh-Hant": "CatchHelper 暫時無法讀取遊戲。",
  ko: "지금은 CatchHelper가 게임을 읽을 수 없어.",
  ja: "CatchHelperは今、ゲームを読み込めない。",
};

/** A switch on the page with the settings. */
export const FASTEST_TEAM: Translations = {
  fr: "Équipe la plus rapide",
  en: "Fastest team",
  es: "Equipo más rápido",
  de: "Schnellstes Team",
  "zh-Hans": "最快的队伍",
  "zh-Hant": "最快的隊伍",
  ko: "가장 빠른 팀",
  ja: "いちばん速いチーム",
};

/** With the names of the game. Its Legendary Mega Raid is the weekly one, whose lower tiers it calls Elite too. */
export const FASTEST_TEAM_EXPLANATION: Translations = {
  fr: "Parmi les équipes qui gagnent à peu près aussi souvent, conseille la plus rapide. Compte pour les Raids Méga des chapitres, les raids chromatiques, l'Élite chromatique, le Raid Méga légendaire chromatique et la capture du World boss.",
  en: "Of the teams that win about equally often, recommends the fastest. Counts for the Mega Raids of the chapters, shiny raids, the shiny Elite, the shiny Legendary Mega Raid and catching the World boss.",
  es: "Entre los equipos que ganan más o menos con la misma frecuencia, recomienda el más rápido. Cuenta para las Incursiones Mega de los capítulos, las incursiones variocolor, la Élite variocolor, la Incursión Mega legendaria variocolor y la captura del Jefe mundial.",
  de: "Empfiehlt von den Teams, die etwa gleich oft gewinnen, das schnellste. Gilt für die Mega-Raids der Kapitel, schillernde Raids, die schillernde Elite, den schillernden Legendären Mega-Raid und das Fangen des Weltbosses.",
  "zh-Hans":
    "在成功率相近的队伍中，推荐最快的一支。适用于章节的超级团体战、异色团体战、异色精英、异色传说超级团体战和捕获世界首领。",
  "zh-Hant":
    "在成功率相近的隊伍中，推薦最快的一支。適用於章節的超級團體戰、異色團體戰、異色菁英、異色傳說超級團體戰和捕獲世界首領。",
  ko: "비슷하게 자주 이기는 팀 중에서 가장 빠른 팀을 추천해. 챕터의 메가 레이드, 색이 다른 레이드, 색이 다른 엘리트, 색이 다른 전설 메가 레이드, 월드 보스 포획에 적용돼.",
  ja: "成功率がほぼ同じチームの中から、いちばん速いチームをすすめる。チャプターのメガレイド、色違いのレイド、色違いのエリート、色違いの伝説メガレイド、ワールドボスの捕獲が対象。",
};

/** A field for a percentage on the page with the settings. */
export const LOOT_LOSS: Translations = {
  fr: "Butin sacrifié pour partir plus haut",
  en: "Loot given up for a higher start",
  es: "Botín que se pierde por una salida más alta",
  de: "Beuteverlust für einen höheren Start",
  "zh-Hans": "为更高的起始层放弃的战利品",
  "zh-Hant": "為更高的起始層放棄的戰利品",
  ko: "더 높은 시작 층을 위해 포기하는 전리품",
  ja: "高い階から始めるためにあきらめる戦利品",
};

export const LOOT_LOSS_EXPLANATION: Translations = {
  fr: "Part du butin moyen que l'étage de départ conseillé dans le Souterrain peut coûter au maximum, en nombre entier de 0 à 100.",
  en: "How much of the average loot the recommended starting floor in the Underground may cost at most, as a whole number from 0 to 100.",
  es: "Cuánto del botín medio puede costar como máximo el piso de salida recomendado en el Subsuelo, en un número entero de 0 a 100.",
  de: "So viel der durchschnittlichen Beute darf die empfohlene Startebene im Untergrund höchstens kosten, als ganze Zahl von 0 bis 100.",
  "zh-Hans": "地下通道中推荐的起始层最多可以损失多少平均战利品，填0到100的整数。",
  "zh-Hant": "地下通道中推薦的起始層最多可以損失多少平均戰利品，填0到100的整數。",
  ko: "지하통로에서 추천하는 시작 층 때문에 평균 전리품을 최대 얼마까지 포기해도 되는지 0에서 100까지의 정수로 정해.",
  ja: "地下通路でおすすめするスタートの階のために、平均の戦利品を最大でどれだけ減らしてよいか、0から100の整数で決める。",
};

/** Stands behind the number in a field, the same in every language. */
export const PERCENT_SIGN: string = "%";

/** For a setting that the browser didn't keep. */
export const NOT_SAVED_SENTENCE: Translations = {
  fr: "Ton choix n'a pas pu être enregistré. Ce qui est affiché ici compte toujours.",
  en: "Your choice could not be saved. What is shown here still counts.",
  es: "No se pudo guardar tu elección. Sigue contando lo que se ve aquí.",
  de: "Deine Auswahl konnte nicht gespeichert werden. Es gilt weiter, was hier steht.",
  "zh-Hans": "你的选择无法保存，仍以这里显示的为准。",
  "zh-Hant": "你的選擇無法儲存，仍以這裡顯示的為準。",
  ko: "선택을 저장하지 못했어. 여기 보이는 설정이 그대로 적용돼.",
  ja: "選んだ内容を保存できなかった。ここに表示されている設定がそのまま使われる。",
};
