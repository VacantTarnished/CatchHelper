/** The text of a data file, with one Pokémon per line, so that a change of the game can be read in the difference of two versions. */
export function toJsonText(rest: object, pokemon: readonly object[]): string {
  const lines: string = pokemon.map((entry: object) => JSON.stringify(entry)).join(",\n");

  return `${JSON.stringify(rest).slice(0, -1)},"pokemon":[\n${lines}\n]}\n`;
}
