import type { Finalist } from "../interfaces/finalist";

/** A team for each slot, in the order of the slots. A slot that gets nobody has an empty one. */
export type Plan = readonly (readonly Finalist[])[];
