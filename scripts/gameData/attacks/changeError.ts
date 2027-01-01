export function createChangeError(place: string): Error {
  return new Error(`The game has changed how it makes the lists of moves: ${place} looks different.`);
}
