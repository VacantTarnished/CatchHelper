/** Every hit does a little more than this much of its damage, whatever the attack or its power. */
export const DAMAGE_START: number = 2;
export const LOWEST_DAMAGE: number = 1;
/** Luck takes up to this part of the damage away, every part of it equally likely. */
export const LUCK_RANGE: number = 0.15;
/** What is left of the damage with the worst luck. */
export const WORST_LUCK: number = 1 - LUCK_RANGE;
/** What is left of it on average, which the game reckons with where it compares attacks. */
export const MEAN_LUCK: number = 1 - LUCK_RANGE / 2;
