import { CANDY_FACTORY } from "./candyFactory.ts";
import { ELITE_LEAGUES } from "./eliteLeagues.ts";
import { LEGENDARY_ZONES } from "./legendaryZones.ts";
import { MEGA_RAIDS } from "./megaRaids.ts";
import type { DummyFight } from "./model/interfaces/dummyFight.ts";
import { POKEBLOCK_BOSSES } from "./pokeblockBoss.ts";
import { SHINY_RAIDS } from "./shinyRaids.ts";
import { WORLD_BOSS } from "./worldBoss.ts";

/** Every fight outside of the Underground, by its name in the address (`&fight=zone`). Another kind of fight adds a file of its own here. */
export const FIGHTS: ReadonlyMap<string, DummyFight> = new Map(
  Object.entries({
    ...LEGENDARY_ZONES,
    ...CANDY_FACTORY,
    ...ELITE_LEAGUES,
    ...MEGA_RAIDS,
    ...POKEBLOCK_BOSSES,
    ...SHINY_RAIDS,
    ...WORLD_BOSS,
  }),
);
