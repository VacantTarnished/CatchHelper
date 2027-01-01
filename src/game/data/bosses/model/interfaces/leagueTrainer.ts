/** One of the trainers of a Pokémon League. */
export interface LeagueTrainer {
  /** What the HP and the damage of the trainer's Pokémon are multiplied with. */
  power: number;
  /** One team, or one for the day and one for the night. The ids stand in the order in which they are sent. */
  teams: readonly (readonly number[])[];
}
