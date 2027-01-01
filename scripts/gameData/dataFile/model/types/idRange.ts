import type { Region } from "../../../rules/model/interfaces/region.ts";

/** The first and last number of some Pokémon in the Pokédex. */
export type IdRange = Pick<Region, "firstId" | "lastId">;
