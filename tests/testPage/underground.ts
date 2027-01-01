import { createFromHtml, getOne } from "./elements.ts";
import { collectExpedition, getExpeditionIn, recallExpedition, startExpedition } from "./expeditionActions.ts";
import { chooseFloor, drawFloorMenu } from "./floorMenu.ts";
import { getCallBackText } from "./gameTexts.ts";
import type { BayParts } from "./model/types/bayParts.ts";
import { isOver } from "./saves/expeditions.ts";
import { TEAM_SIZE } from "./saves/madeUpSaves.ts";
import type { SavedExpedition } from "./saves/model/interfaces/savedExpedition.ts";
import type { SavedPokemon } from "./saves/model/interfaces/savedPokemon.ts";
import { getLanguage, getName, getThemeName, perDay, picked, save, slotCount } from "./state.ts";
import { openTeamPopup } from "./teamPopup.ts";
import { createUndergroundFight } from "./undergroundFight.ts";

// The imitation of the game's Underground. It does to the page and to the save what the game does, as far as CatchHelper
// can notice it, and is no part of the extension.
// Each slot keeps its frame, and every second the game writes the parts in it anew that have changed.

const FIGHT_MILLISECONDS: number = 200;
const REDRAW_MILLISECONDS: number = 1000;

export function fillUnderground(): void {
  const root: HTMLElement = getOne("#ug-root");
  root.innerHTML = `
    <div class="map-region ug" data-tab="exp">
      <div class="map-head"><h2>Underground</h2><span class="map-sum"></span></div>
      <div class="map-body">
        <div class="seg ug-tabs">
          <button data-ug-tab="exp" class="on">Expeditions</button>
          <button data-ug-tab="geo">Geodes</button>
          <button data-ug-tab="shop">Shop</button>
        </div>
        <div class="ug-page ug-pg-exp"><div class="ug-bays" data-ug-bays></div></div>
        <div class="ug-page ug-pg-geo">No geodes yet.</div>
        <div class="ug-page ug-pg-shop">Nothing for sale.</div>
      </div>
    </div>
    <div class="ug-big" data-ug-big hidden></div>`;
  root.onclick = (event: MouseEvent): void => {
    if (event.target instanceof Element) {
      handleClick(event.target);
    }
  };
  root.onchange = (event: Event): void => {
    if (event.target instanceof HTMLSelectElement) {
      chooseFloor(event.target);
    }
  };

  drawUnderground();
  setInterval(drawUnderground, REDRAW_MILLISECONDS);
  setInterval(moveFights, FIGHT_MILLISECONDS);
}

function handleClick(clicked: Element): void {
  const { ugTab, ugSlot, ugGo, ugStop, ugTake, ugFollow }: DOMStringMap =
    clicked.closest<HTMLElement>("button, [data-ug-follow]")?.dataset ?? {};
  const enlarged: HTMLElement = getOne("[data-ug-big]");

  if (ugTab !== undefined) {
    openTab(ugTab);
  } else if (ugSlot !== undefined) {
    openTeamPopup(createUndergroundFight(Number(ugSlot), drawUnderground));
  } else if (ugGo !== undefined) {
    startExpedition(Number(ugGo));
  } else if (ugStop !== undefined) {
    recallExpedition(Number(ugStop));
  } else if (ugTake !== undefined) {
    collectExpedition(Number(ugTake));
  } else if (!enlarged.hidden) {
    enlarged.hidden = true;
    enlarged.replaceChildren();
  } else if (ugFollow !== undefined && getExpeditionIn(Number(ugFollow)) !== undefined) {
    enlarged.hidden = false;
    drawBay(enlarged, Number(ugFollow));
  }

  drawUnderground();
}

function openTab(name: string): void {
  getOne(".map-region.ug").dataset["tab"] = name;

  for (const button of document.querySelectorAll<HTMLElement>("[data-ug-tab]")) {
    button.classList.toggle("on", button.dataset["ugTab"] === name);
  }
}

/** The game's scenes change all the time while an expedition runs. */
function moveFights(): void {
  for (const scene of document.querySelectorAll(".ug-bay.run .ug-scene")) {
    scene.classList.toggle("hit");
  }
}

function drawUnderground(): void {
  getOne(".map-sum").textContent = `Expeditions: ${perDay - save.under.sent}/${perDay}`;

  for (let slot: number = 0; slot < slotCount; slot++) {
    drawBay(getOne("[data-ug-bays]"), slot);
  }
}

function drawBay(place: HTMLElement, slot: number): void {
  const expedition: SavedExpedition | undefined = getExpeditionIn(slot);
  const bay: HTMLElement = place.querySelector<HTMLElement>(`.ug-bay[data-bay="${slot}"]`) ?? addBay(place, slot);
  const scene: HTMLElement = getOne(".ug-scene", bay);
  bay.className = `ug-bay ${getStateClass(expedition)}`;
  scene.className = `ug-scene t-${expedition?.theme ?? save.under.next[slot] ?? ""} own${scene.classList.contains("hit") ? " hit" : ""}`;

  for (const [part, html] of Object.entries(drawParts(slot, expedition))) {
    const element: HTMLElement = getOne(`[data-p="${part}"]`, bay);

    if (element.dataset["v"] !== html) {
      element.innerHTML = html;
      element.dataset["v"] = html;
    }
  }
}

function addBay(place: HTMLElement, slot: number): HTMLElement {
  const bay: HTMLElement = createFromHtml(`
    <div class="ug-bay" data-bay="${slot}">
      <div class="ug-scene" data-ug-follow="${slot}"><div class="ug-tl"><span class="ug-tpill" data-p="theme"></span></div>
        <span class="ug-from-box" data-p="from"></span></div>
      <div class="ug-ctl"><div class="ug-slots" data-p="slots"></div><div class="ug-info"><span class="ug-log" data-p="log"></span><span class="ug-gain"><span data-p="xp"></span></span></div><span class="ug-btn" data-p="btn"></span></div>
      <div class="ug-veil" data-p="veil"></div>
    </div>`);
  place.append(bay);

  return bay;
}

function getStateClass(expedition: SavedExpedition | undefined): string {
  if (expedition === undefined) {
    return "idle";
  }

  return isOver(expedition, Date.now()) ? "done" : "run";
}

function drawParts(slot: number, expedition: SavedExpedition | undefined): BayParts {
  const theme: string = getThemeName(expedition?.theme ?? save.under.next[slot] ?? "");

  if (expedition === undefined) {
    return {
      theme,
      from: drawFloorMenu(slot),
      slots: drawMembers(slot),
      log: "",
      xp: "",
      btn: drawStart(slot),
      veil: "",
    };
  }

  const over: boolean = isOver(expedition, Date.now());
  const seconds: number = Math.floor((Date.now() - expedition.start) / 1000);

  return {
    theme,
    from: `Rewards ×${expedition.from}`,
    slots: expedition.mons
      .map((member: SavedPokemon) => `<span class="ug-slot full lock">${getName(member)}</span>`)
      .join(""),
    // Something that is new every second, like the fights of the game.
    log: `Floor ${1 + (seconds % 90)}: a wild Tyranitar.`,
    xp: '<b class="xp-tag">+12,345 XP</b>',
    btn: over ? "" : `<button class="btn outline" data-ug-stop="${slot}">${getCallBackText(getLanguage())}</button>`,
    veil: over ? `<div class="ug-rc"><button class="btn gold" data-ug-take="${slot}">COLLECT</button></div>` : "",
  };
}

function drawStart(slot: number): string {
  const ready: boolean = picked[slot]?.length === TEAM_SIZE && save.under.sent < perDay;

  return `<button class="mp-go" data-ug-go="${slot}"${ready ? "" : " disabled"}>START</button>`;
}

function drawMembers(slot: number): string {
  return Array.from({ length: TEAM_SIZE }, (_: unknown, index: number) => {
    const member: SavedPokemon | undefined = picked[slot]?.[index];

    return `<button class="ug-slot ${member === undefined ? "plus" : "full"}" data-ug-slot="${slot}">${member === undefined ? "+" : getName(member)}</button>`;
  }).join("");
}
