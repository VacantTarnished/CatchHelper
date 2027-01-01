import { createFromHtml, getOne } from "./elements.ts";
import type { OptionsEntry } from "./model/interfaces/optionsEntry.ts";
import { closePopup, showPopup } from "./popupPlace.ts";

// The game's popup with its settings. The game writes the entries and the page anew at each choice, and also after a switch that changes how
// the page looks. The popup itself is made anew whenever it is opened.

const NARROW_WIDTH: number = 600;
const ENTRIES: readonly OptionsEntry[] = [
  { group: "Game", id: "general", name: "General", color: "--red" },
  { group: "Game", id: "notif", name: "Notifications", color: "--yellow" },
  { group: "Game", id: "lang", name: "Language", color: "--blue" },
  { group: "Display", id: "graphics", name: "Graphics", color: "--gold-soft" },
  { group: "Display", id: "anim", name: "Animations", color: "--pink" },
  { group: "Display", id: "perf", name: "Performance", color: "--green" },
  { group: "Account", id: "account", name: "Account", color: "--blue" },
  { group: "Help", id: "news", name: "News", color: "--yellow", fresh: true },
];
const SWITCHES: readonly string[] = ["First switch", "Second switch", "Third switch", "Fourth switch"];

const switchedOn: Set<string> = new Set([SWITCHES[0] ?? ""]);
let chosen: string = "general";

export function prepareOptions(): void {
  getOne("#options-btn").onclick = openOptions;
}

function openOptions(): void {
  const popup: HTMLElement =
    createFromHtml(`<div class="modal dexcard-modal gd-modal opt-modal"><div class="modal-body"><div class="gd-in">
    <div class="dc-head"><h2>Settings</h2><button class="dc-x" aria-label="Close">×</button></div>
    <div class="gd-wrap"><nav class="gd-nav"></nav><div class="gd-page"></div></div>
    <div class="gd-foot op-foot"><span class="op-saved">Autosave · 5 s</span><span>Test page</span></div>
  </div></div></div>`);
  getOne(".dc-x", popup).onclick = closePopup;
  const sizes: ResizeObserver = new ResizeObserver(() => {
    popup.classList.toggle("narrow", popup.offsetWidth < NARROW_WIDTH);
  });
  sizes.observe(popup);
  showPopup(popup, () => {
    sizes.disconnect();
  });
  choose("general", false);
}

function choose(id: string, keepPlace: boolean): void {
  chosen = id;
  const page: HTMLElement = getOne(".gd-page");
  const place: number = keepPlace ? page.scrollTop : 0;
  page.innerHTML = drawPage(ENTRIES.find((entry: OptionsEntry) => entry.id === id)?.name ?? "");
  page.scrollTop = place;
  getOne(".gd-nav").innerHTML = drawEntries();

  for (const entry of document.querySelectorAll<HTMLElement>(".gd-item[data-p]")) {
    entry.onclick = (): void => {
      choose(entry.dataset["p"] ?? "", false);
    };
  }

  getOne(".gd-item.on").scrollIntoView({ block: "nearest", inline: "nearest" });
  prepareSwitches(page);
}

function drawEntries(): string {
  return ENTRIES.map(({ group, id, name, color, fresh = false }: OptionsEntry, place: number) => {
    const heading: string = ENTRIES[place - 1]?.group === group ? "" : `<div class="gd-grp">${group}</div>`;
    const mark: string = fresh ? '<span class="gd-new">NEW</span>' : "";

    return `${heading}<button class="gd-item${id === chosen ? " on" : ""}" data-p="${id}" style="--ic:var(${color})"><span class="gd-ic"><img src="assets/ui/${id}.png" alt=""></span><span class="gd-lbl">${name}</span>${mark}</button>`;
  }).join("");
}

function drawPage(name: string): string {
  const rows: string[] = SWITCHES.map((label: string) => {
    const on: boolean = switchedOn.has(label);

    return `<div class="op-row${on ? " on" : ""}" data-sw="${label}" role="switch" aria-checked="${on}" tabindex="0"><span class="t"><b>${label}</b><small>Nothing happens, but the game would write its page anew.</small></span><span class="op-sw"></span></div>`;
  });

  return `<div class="op-page"><h3>${name}</h3><div class="op-card">${rows.join("")}</div></div>`;
}

function prepareSwitches(page: HTMLElement): void {
  for (const row of page.querySelectorAll<HTMLElement>("[data-sw]")) {
    const label: string = row.dataset["sw"] ?? "";
    row.onclick = (): void => {
      if (!switchedOn.delete(label)) {
        switchedOn.add(label);
      }

      choose(chosen, true);
    };
  }
}
