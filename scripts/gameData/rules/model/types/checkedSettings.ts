import type { ExpectedSetting } from "./expectedSetting.ts";

/** Settings that the script only compares, by where they stand. */
export type CheckedSettings = Readonly<Record<string, ExpectedSetting>>;
