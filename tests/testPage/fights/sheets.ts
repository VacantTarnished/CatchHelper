import type { MapSheet } from "./model/interfaces/mapSheet.ts";

/** What the game shows of a fight on its map, as far as the extension looks at it. */
export function createMapSheet({ title, className, attributes, start = "" }: MapSheet): string {
  return `<div class="pg-info"><div class="mp-det ${className}"><h3>${title}</h3>
    <div class="dc-sec lz-team"><button class="lz-mons" ${attributes} data-opens-popup>Choose the team</button></div>${start}</div></div>`;
}

/** A picture of an item in the head of the popup. It has nothing on it, but the game's name for the item is in its address. */
export function createItemPicture(item: string): string {
  return `<span class="evt-leg"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' id='${item}'/%3E" alt=""></span>`;
}

/** The head of the popup for a fight against a single Pokémon. */
export function createPopupHead(title: string, bossId: number): string {
  return `<span class="evt-leg"><div class="sprbox"><img alt="" data-id="${bossId}"></div></span><h2>${title}</h2>`;
}
