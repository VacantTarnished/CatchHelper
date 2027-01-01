import type { KnownAdvice } from "../interfaces/knownAdvice";
import type { NoAdvice } from "../interfaces/noAdvice";

/** What there is to say about all slots. */
export type UndergroundAdvice = KnownAdvice | NoAdvice;
