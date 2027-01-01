/** One language of the game, with the names and texts that the game shows in it. The game itself is written in French. */
export interface Language {
  key: string;
  getPokemonName: (id: number, french: string) => string;
  getMoveName: (key: string, french: string) => string;
  translate: (french: string) => string;
  translateType: (french: string) => string;
}
