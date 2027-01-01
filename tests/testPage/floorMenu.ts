import { chosenFloors, record } from "./state.ts";

// The game's menu for the floor to start on. It is in the slot and in the popup for choosing its team, and both choose the same.

/** The game's, each open once the player has cleared it. */
const START_FLOORS: readonly number[] = [1, 25, 50, 75, 100, 150];

/** Empty as long as there is nothing to choose, as in the game. */
export function drawFloorMenu(slot: number): string {
  const [first, ...others]: number[] = START_FLOORS.filter((floor: number) => floor === 1 || floor <= record);

  if (first === undefined || others.length === 0) {
    return "";
  }

  const options: string[] = [first, ...others].map(
    (floor: number) =>
      `<option value="${floor}"${floor === chosenFloors[slot] ? " selected" : ""}>Start: floor ${floor}</option>`,
  );

  return `<label class="ug-from"><select data-ug-from="${slot}">${options.join("")}</select></label>`;
}

export function chooseFloor(menu: HTMLSelectElement): void {
  chosenFloors[Number(menu.dataset["ugFrom"])] = Number(menu.value);
}
