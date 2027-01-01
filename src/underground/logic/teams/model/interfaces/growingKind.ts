import type { Finalist } from "./finalist";
import type { Kind } from "./kind";

/** A kind while its members are still being collected. */
export interface GrowingKind extends Kind {
  members: Finalist[];
}
