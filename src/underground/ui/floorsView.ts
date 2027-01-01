import type { Language } from "../../game/data/model/types/language";
import { getStartText } from "../../game/data/names";
import type { FloorEstimate } from "../logic/floors/model/interfaces/floorEstimate";
import { createElement } from "../../ui/elements";
import { toRangeText } from "../../ui/floorRange";

/** Such as "Start: floor 50 → 177–248": where to start, and between which floors the team then falls. */
export function drawFloors(floors: FloorEstimate, className: string, language: Language): HTMLElement {
  const view: HTMLElement = createElement("p", className);
  const startView: HTMLElement = createElement("span", "start");
  startView.append(createElement("span", "start-floor", getStartText(floors.start, language)), " → ");
  view.append(startView, createElement("span", "range", toRangeText(floors)));

  return view;
}
