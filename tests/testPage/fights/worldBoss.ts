import { BOSS_WEEK } from "../saves/bossWeek.ts";
import type { DummyFight } from "./model/interfaces/dummyFight.ts";
import { createPopupHead } from "./sheets.ts";

const ARCEUS: number = 493;
const OTHER_BOSS: number = 150;
const TEAM_SIZE: number = 6;
/** The way through the event: the capture, the second shield, Elite I to V and the shiny one. */
const STEPS: number = 8;
const STEPS_BEFORE_ELITE: number = 2;
/** Under which name the game keeps the team for the next attack on the shield. */
export const SHIELD_TEAM_KEY: string = "wb";

/** The fight whose attackers rest by a list of their own. */
export const SECOND_SHIELD: string = "secondShield";
/** What does more damage to a bar of the type Fire, Water and Psychic. */
const FAVORED_TYPES: readonly (readonly string[])[] = [
  ["water", "ground", "rock"],
  ["grass", "electric"],
  ["bug", "ghost", "dark"],
];

const SHIELD_HEAD: string = '<span class="evt-leg wb-leg"><img src="data:," alt=""></span><h2>Attack team</h2>';

/** The weekly world boss, written after the game's code. Nobody has seen it in the running game yet. */
export const WORLD_BOSS: Readonly<Record<string, DummyFight>> = {
  shield: {
    label: "Shield of the world boss",
    screen: "raid",
    sheet: createEvent(createShield('<div class="wb-st"></div>')),
    popupHead: SHIELD_HEAD,
    size: TEAM_SIZE,
    teamKey: SHIELD_TEAM_KEY,
  },
  [SECOND_SHIELD]: {
    label: "Second shield of the world boss",
    screen: "raid",
    sheet: createEvent(
      createShield(
        '<button class="btn outline wb-back" data-wbz-way>Path</button><div class="wb-st toned"></div>',
        '<span data-note></span><button class="btn outline" data-next-note>Break the bar</button>',
      ),
    ),
    popupHead: SHIELD_HEAD,
    notes: FAVORED_TYPES.map(
      (types: readonly string[]) => `<span class="wb-bonus">Damage ×1.5: ${createTypeBadges(types)}</span>`,
    ),
    size: TEAM_SIZE,
    teamKey: SHIELD_TEAM_KEY,
  },
  capture: createCapture("Capture of the world boss", ARCEUS),
  worldBossElite: createElite("Elite III of the world boss", 3),
  worldBossRunning: createElite("Elite V of the world boss, while the fight runs", 5, "data-wbz-go"),
  worldBossShiny: createElite("Shiny world boss", 6),
  otherWorldBoss: createCapture("Another world boss than in the data (no row)", OTHER_BOSS),
};

/** Both shields look alike but for the picture above them and what stands below the team. */
function createShield(picture: string, belowTeam: string = ""): string {
  return `<div class="map-body rh-body wb-body">${picture}<div class="wb-ctl"><div class="wb-left">
    <div class="dc-sec lz-team wb-capteam wb-atkteam"><h4>Attack team <b>1 / 3</b></h4>
      <button class="lz-mons" data-wb-pick data-opens-popup>Choose the team</button>${belowTeam}</div></div></div></div>`;
}

function createTypeBadges(types: readonly string[]): string {
  return types.map((type: string) => `<span class="type" data-type="${type}">${type}</span>`).join(" ");
}

function createCapture(label: string, bossId: number): DummyFight {
  return createSoloFight(label, '<div class="mp-hero raid-hero wb-caphero"></div>', createPopupHead(label, bossId));
}

/** The shiny one is number 6. The button that starts the fight says which one it is, but not the one that goes on with it. */
function createElite(label: string, tier: number, startMark: string = `data-wbz-elite="${tier}"`): DummyFight {
  return createSoloFight(
    label,
    `<div class="mp-hero raid-hero wb-caphero two" data-wb-type="fire"><span class="lz-st">Fewer conditions</span></div>
      <div class="lz-rail wb-way">${createSteps(tier + STEPS_BEFORE_ELITE - 1)}</div>
      <button class="btn" ${startMark}>Fight</button>`,
    `${createPopupHead(label, ARCEUS)}<span class="evt-meta">${createTypeBadges(BOSS_WEEK.types)}
      <span class="ug-foes evt-legends"><b>Legendaries</b><span>0/1</span></span></span>`,
  );
}

function createSteps(current: number): string {
  return Array.from({ length: STEPS }, (_: unknown, place: number) => {
    const state: string = place < current ? "got" : "rnd";

    return `<div class="lz-st ${place === current ? "cur" : state}"></div>`;
  }).join("");
}

function createSoloFight(label: string, picture: string, popupHead: string): DummyFight {
  return {
    label,
    screen: "raid",
    sheet: createEvent(
      `<div class="map-body rh-body"><div class="mp-det raid-solo wb-capdet">${picture}<div class="mp-in">
        <div class="dc-sec lz-team wb-capteam"><h4>Team</h4>
          <button class="lz-mons" data-wbz-team data-opens-popup>Choose the team</button></div></div></div></div>`,
    ),
    popupHead,
    size: TEAM_SIZE,
    teamKey: `zone:${ARCEUS}`,
  };
}

/** The drawer over the event screen, in which the game shows one event at a time. */
function createEvent(content: string): string {
  return `<div id="raid-root" class="pn-on"><div class="pg-narrow rh-pn wide" data-pn="wb"><div class="pg-scrim in"></div>
    <div class="pg-info det-open det-in rh-pane" role="dialog" aria-modal="true"><div id="wb-root" class="rh-pn-box">
      <div class="map-region wb-view"><div class="map-head"><h2>World boss</h2></div>${content}</div></div></div></div></div>`;
}
