import { OwnFights } from "../../../src/bossFights/ownFights";
import { Portions } from "../../../src/pacing/portions";

/** For tests that wait for the result, however long it takes. */
export const PATIENT: Portions = new Portions(new AbortController().signal);

/** The fights for those tests, without any helpers. */
export const PAGE_FIGHTS: OwnFights = new OwnFights(PATIENT);
