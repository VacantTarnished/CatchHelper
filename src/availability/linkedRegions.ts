/**
 * While two regions are linked, Pokémon from the new one fight only there, and all others only elsewhere. Without a
 * link everyone may go. `region` is where the fight is.
 */
export function mayFightIn(region: string, homeRegion: string, linkedRegion: string | undefined): boolean {
  return areOnSameSide(region, homeRegion, linkedRegion);
}

/** Whether both are the new region, or none of them is. Without a link there are no sides. */
export function areOnSameSide(region: string, otherRegion: string, linkedRegion: string | undefined): boolean {
  return linkedRegion === undefined || (region === linkedRegion) === (otherRegion === linkedRegion);
}

/** The same for a fight that is in no region, but that the game keeps Pokémon from the new region out of all the same. */
export function mayFightOutside(homeRegion: string, linkedRegion: string | undefined): boolean {
  return homeRegion !== linkedRegion;
}
