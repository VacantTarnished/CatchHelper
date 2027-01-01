import type { Labels } from "./model/types/labels.ts";

// The few texts of the game whose length or number matters here. Everything else on the page stays English.

const ENGLISH: string = "en";
/** The button that ends a running expedition. */
const CALL_BACK: Labels = {
  fr: "Rappeler",
  en: "Call back",
  es: "Hacer volver",
  de: "Zurückrufen",
  "zh-Hans": "召回",
  "zh-Hant": "召回",
  ko: "귀환",
  ja: "呼び戻す",
};
/** What the popup for choosing a team is headed with. */
const TEAM_TITLES: Labels = {
  fr: "Équipe {n} · Souterrain",
  en: "Team {n} · Underground",
  es: "Equipo {n} · Subsuelo",
  de: "Team {n} · Untergrund",
  "zh-Hans": "队伍{n} · 地下通道",
  "zh-Hant": "隊伍{n} · 地下通道",
  ko: "팀 {n} · 지하통로",
  ja: "チーム{n} · 地下通路",
};
/** What stands under a Pokémon in the list of the popup that is picked for another slot already. */
const TEAM_LABELS: Labels = {
  fr: "Éq. {n}",
  en: "Team {n}",
  es: "Eq. {n}",
  de: "Team {n}",
  "zh-Hans": "队伍{n}",
  "zh-Hant": "隊伍{n}",
  ko: "팀 {n}",
  ja: "チーム{n}",
};

export function getCallBackText(language: string): string {
  return getText(CALL_BACK, language);
}

/** The game counts the slots from 1 here. */
export function getTeamTitle(slot: number, language: string): string {
  return getText(TEAM_TITLES, language).replace("{n}", String(slot + 1));
}

export function getTeamLabel(slot: number, language: string): string {
  return getText(TEAM_LABELS, language).replace("{n}", String(slot + 1));
}

function getText(texts: Labels, language: string): string {
  return texts[language] ?? texts[ENGLISH] ?? "";
}
