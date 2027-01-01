import { createFromHtml, getOne, getOneOf } from "./elements.ts";
import type { PopupFight } from "./model/interfaces/popupFight.ts";
import type { SavedPokemon } from "./saves/model/interfaces/savedPokemon.ts";
import { getName } from "./state.ts";

// The game's popup for choosing a team. It is made when it is opened for the first time and then stays in the page. The game
// writes nearly everything in it anew at each click, whichever fight it is for.

const MOST_ENTRIES: number = 80;
/** From here on the logbook stands beside the team, and is a tab below this width. */
const WIDE: MediaQueryList = matchMedia("(min-width: 1000px)");
/** One pixel wider than that, the places of the team may lie beside it. */
const WIDE_FOR_TEAM: MediaQueryList = matchMedia("(min-width: 1001px)");
const LOW: MediaQueryList = matchMedia(
  "(min-width: 641px) and (max-height: 820px), (min-width: 641px) and (max-width: 1000px)",
);

let fight: PopupFight | undefined;
let logbookOpen: boolean = false;

export function openTeamPopup(openedFor: PopupFight): void {
  fight = openedFor;
  logbookOpen = false;

  if (document.querySelector("#evt-pick") === null) {
    document.body.append(createPopup());
  }

  getOneOf(HTMLInputElement, "#evt-search").value = "";
  getOne("#evt-pick").classList.add("open");
  drawPopup();
}

function closePopup(): void {
  getOne("#evt-pick").classList.remove("open");
  fight = undefined;
}

function createPopup(): HTMLElement {
  const popup: HTMLElement = createFromHtml(`
    <div class="evt-pick-back" id="evt-pick"><div class="evt-pick" role="dialog" aria-modal="true">
      <div class="evt-head"><div class="map-region team-panel"><div class="map-head" id="evt-pick-head"></div>
        <div class="rp-fuse" id="evt-fuse"><div class="team-slots" id="evt-team"></div><span class="rp-div"></span><div id="evt-pop-side"></div></div></div>
      <div class="evt-lendline" id="evt-lendline" hidden></div>
      <div class="rp-search"><div id="evt-pop"></div>
      <div class="rp-bar"><div class="evt-seg" id="evt-seg" hidden></div><div class="pc-filters">
        <input type="search" id="evt-search" placeholder="Search a Pokémon…" autocomplete="off">
      </div></div><div class="pc-active" id="evt-active" hidden></div></div></div>
      <div class="pc-grid" id="evt-pc"></div><div class="evt-lend" id="evt-lend" hidden></div><div class="evt-log" id="evt-log" hidden></div>
      <div class="evt-foot" id="evt-foot">Levels above 100 count as 100</div>
      <div class="evt-go" id="evt-go" hidden></div>
    </div></div>`);

  popup.onclick = (event: MouseEvent): void => {
    if (event.target instanceof Element) {
      handleClick(event.target, popup);
    }
  };
  popup.onchange = (event: Event): void => {
    if (event.target instanceof HTMLSelectElement) {
      fight?.onSideChange?.(event.target);
      drawPopup();
    }
  };
  getOneOf(HTMLInputElement, "#evt-search", popup).oninput = drawEntries;

  for (const query of [WIDE, WIDE_FOR_TEAM, LOW]) {
    query.addEventListener("change", () => {
      if (fight !== undefined) {
        drawPopup();
      }
    });
  }

  return popup;
}

function handleClick(clicked: Element, popup: HTMLElement): void {
  const uid: string | undefined = clicked.closest<HTMLElement>(".pc-cell")?.dataset["uid"];
  const place: string | undefined = clicked.closest<HTMLElement>(".slot.filled")?.dataset["slot"];
  const logged: string | undefined = clicked.closest<HTMLElement>("[data-log]")?.dataset["log"];
  const tab: string | undefined = clicked.closest<HTMLElement>("[data-tab]")?.dataset["tab"];

  if (clicked === popup || clicked.closest("[data-evt-close]") !== null) {
    closePopup();
  } else if (clicked.closest(".mp-go") !== null) {
    const start: (() => void) | undefined = fight?.start;
    closePopup();
    start?.();
  } else if (clicked.closest("#evt-opt") !== null) {
    changeTeam((team: SavedPokemon[]) => {
      team.length = 0;
      team.push(...sortStrongestFirst(getChoices()).slice(0, getOwnPlaces()));
    });
  } else if (uid !== undefined) {
    pick(uid);
  } else if (place !== undefined) {
    changeTeam((team: SavedPokemon[]) => team.splice(Number(place), 1));
  } else if (logged !== undefined) {
    changeTeam((team: SavedPokemon[]) =>
      team.splice(0, team.length, ...(fight?.loggedTeams?.[Number(logged)] ?? []).filter(isFree)),
    );
  } else if (tab !== undefined) {
    logbookOpen = tab === "log";
    drawPopup();
  }
}

function isFree(pokemon: SavedPokemon): boolean {
  return getChoices().includes(pokemon);
}

function getChoices(): SavedPokemon[] {
  return fight?.getChoices() ?? [];
}

function pick(uid: string): void {
  const pokemon: SavedPokemon | undefined = getChoices().find((candidate: SavedPokemon) => candidate.uid === uid);

  if (pokemon !== undefined && fight !== undefined && fight.team.length < getOwnPlaces()) {
    changeTeam((team: SavedPokemon[]) => team.push(pokemon));
  }
}

function getOwnPlaces(): number {
  return fight?.ownPlaces ?? fight?.size ?? 0;
}

function changeTeam(change: (team: SavedPokemon[]) => unknown): void {
  if (fight !== undefined) {
    change(fight.team);
    fight.onChange();
    drawPopup();
  }
}

function drawPopup(): void {
  if (fight === undefined) {
    return;
  }

  const { head, size, team, lent = [], loggedTeams, canBorrow = false, drawSide, start }: PopupFight = fight;
  const logbookBeside: boolean = loggedTeams !== undefined && WIDE.matches;
  const logbookAsTab: boolean = loggedTeams !== undefined && !WIDE.matches;
  const popup: HTMLElement = getOne("#evt-pick .evt-pick");
  popup.classList.toggle("compact", LOW.matches);
  popup.classList.toggle("low", LOW.matches);

  getOne("#evt-pick-head").innerHTML =
    `${head}<div class="map-sum"><button class="btn small" id="evt-opt">Optimize</button><button class="evt-x dc-x" data-evt-close title="Close">×</button></div>`;
  getOne("#evt-lendline").hidden = !canBorrow;
  getOne("#evt-lendline").innerHTML = "<span>Lent by your friends: <b>0 / 1</b></span>";
  getOne("#evt-go").hidden = start === undefined;
  getOne("#evt-go").innerHTML =
    `${drawSide?.() ?? ""}<button class="mp-go"${team.length < size ? " disabled" : ""}>START</button>`;
  getOne("#evt-team").className = `team-slots${getTeamLayout()}`;
  getOne("#evt-team").innerHTML = Array.from({ length: size }, (_: unknown, place: number) =>
    drawPlace([...team, ...lent][place], place),
  ).join("");

  getOne("#evt-fuse").classList.toggle("rp-log", logbookBeside);
  getOne("#evt-pop-side").innerHTML = logbookBeside ? `<div class="evt-log">${drawLogbook()}</div>` : "";
  getOne("#evt-pop").innerHTML = "";
  getOne("#evt-seg").hidden = !logbookAsTab;
  getOne("#evt-seg").innerHTML = logbookAsTab
    ? '<div class="seg"><button data-tab="pc">My PC</button><button data-tab="log">Logbook</button></div>'
    : "";
  getOne("#evt-pc").hidden = logbookAsTab && logbookOpen;
  getOne("#evt-log").hidden = !(logbookAsTab && logbookOpen);
  getOne("#evt-log").innerHTML = logbookAsTab ? drawLogbook() : "";
  drawEntries();
}

/** The game lays its places down, but not beside the logbook in a high window, and makes them small above a narrow list. */
function getTeamLayout(): string {
  const logbookBesideTeam: boolean = fight?.loggedTeams !== undefined && !LOW.matches;

  if (WIDE_FOR_TEAM.matches && !logbookBesideTeam) {
    return " lying";
  }

  return LOW.matches ? " mini" : "";
}

function drawPlace(pokemon: SavedPokemon | undefined, place: number): string {
  if (pokemon === undefined) {
    return `<div class="slot empty" data-slot="${place}"><span>Free slot</span></div>`;
  }

  return `<div class="slot filled${isLent(pokemon) ? " lent" : ""}" data-slot="${place}" data-uid="${pokemon.uid}"><div class="name">${getName(pokemon)}</div><div class="lv">${drawShinyMark(pokemon)}Lv. ${pokemon.level}</div></div>`;
}

function isLent(pokemon: SavedPokemon): boolean {
  return fight?.lent?.includes(pokemon) === true;
}

function drawShinyMark({ shiny }: SavedPokemon): string {
  return shiny ? '<i class="shiny-ico"></i>' : "";
}

function drawLogbook(): string {
  const entries: string[] = (fight?.loggedTeams ?? []).map(
    (team: readonly SavedPokemon[], index: number) =>
      `<div class="ug-lg"><span class="ug-lg-i"><b>Floor ${170 - index}</b><small>${team.map(getName).join(", ")}</small></span><button class="btn small ghost" data-log="${index}">Use again</button></div>`,
  );

  return `<div class="ug-lg-h"><b>Logbook</b></div>${entries.join("") || "<p>Your teams appear here after an expedition.</p>"}`;
}

function drawEntries(): void {
  const search: string = getOneOf(HTMLInputElement, "#evt-search").value.toLowerCase();
  const locked: ReadonlyMap<SavedPokemon, string> = fight?.getLocked?.() ?? new Map<SavedPokemon, string>();
  const entries: string[] = [...sortStrongestFirst(getChoices()), ...sortStrongestFirst([...locked.keys()])]
    .filter((pokemon: SavedPokemon) => getName(pokemon).toLowerCase().includes(search))
    .slice(0, MOST_ENTRIES)
    .map((pokemon: SavedPokemon) => drawEntry(pokemon, locked.get(pokemon)));
  getOne("#evt-pc").innerHTML = entries.join("");
}

/** One that can't be picked has a label that says why, such as the team that it is in already. */
function drawEntry(pokemon: SavedPokemon, lockLabel: string | undefined): string {
  if (lockLabel !== undefined) {
    return `<div class="pc-cell evt-lock" data-uid="${pokemon.uid}">${getName(pokemon)}<span class="lvl evt-cd">${lockLabel}</span></div>`;
  }

  return `<div class="pc-cell" data-uid="${pokemon.uid}">${getName(pokemon)}<span class="lvl">${drawShinyMark(pokemon)}Lv. ${pokemon.level}, rank ${pokemon.rank ?? 0}</span></div>`;
}

function sortStrongestFirst(pokemon: SavedPokemon[]): SavedPokemon[] {
  return pokemon.sort(
    (first: SavedPokemon, second: SavedPokemon) => second.level - first.level || (second.rank ?? 0) - (first.rank ?? 0),
  );
}
