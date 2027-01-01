/** Some floors in a row, mostly those from one guard to the next. A team enters them with everyone at full HP. */
export interface Stage {
  firstFloor: number;
  /** Its wild Pokémon still belong to the stage, but not a guard on it. */
  lastFloor: number;
  /** Whether it begins with the guard of its first floor, whose wild Pokémon belong to the stage before. */
  guarded: boolean;
}
