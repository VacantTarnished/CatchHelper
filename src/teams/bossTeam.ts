import { createBossFighters } from "../bossFights/bossFighters";
import type { FightRunner } from "../bossFights/model/interfaces/fightRunner";
import { getPace } from "../fights/waitingTimes";
import type { Fighter } from "../fights/model/interfaces/fighter";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { Portions } from "../pacing/portions";
import { listStatusGivers } from "../switches/statusGivers";
import { findChallengeTeam } from "./challengeTeam";
import { leaveOutUnusedForms } from "./logic/bestArceusForms";
import { BossTries } from "./logic/bossTries";
import { FasterTeam } from "./logic/fasterTeam";
import { findGiversBeside } from "./logic/giversBeside";
import { GiverSearch } from "./logic/giverSearch";
import type { Raider } from "./logic/model/interfaces/raider";
import type { RaidTeam } from "./logic/model/types/raidTeam";
import { chooseRaiders, sortByFirstSight, toPokemon, toRaider, USUAL_FIRST_CHOICE } from "./logic/raiders";
import { addSize } from "./logic/taskSize";
import type { SizedBossTask } from "./logic/model/types/sizedBossTask";
import type { BossTask } from "./model/interfaces/bossTask";
import type { ChallengeTask } from "./model/interfaces/challengeTask";
import type { GiverChoice } from "./model/interfaces/giverChoice";
import type { SearchEffort } from "./model/interfaces/searchEffort";

/** With four times as many tries the teams won only about 0.3 of 100 fights more in our trials, with fewer clearly less. */
const EFFORT: SearchEffort = {
  ...USUAL_FIRST_CHOICE,
  triesOfNewcomer: 8,
  mostChoices: 40,
  triesOfChange: 4,
  mostSteps: 6,
  rounds: [
    { teams: 60, tries: 20 },
    { teams: 20, tries: 80 },
  ],
  lastRounds: [
    { teams: 8, tries: 300 },
    { teams: 4, tries: 1000 },
  ],
};

/**
 * The team that wins most often against a boss, the one who does best at first sight first. Empty when there is nobody to send.
 * How often it won here isn't told, because that is too good for the team that did best (`src/estimates/`).
 */
export async function findBossTeam(
  task: BossTask,
  portions: Portions,
  fights: FightRunner,
  onSearch?: () => void,
): Promise<OwnedPokemon[]> {
  return search(toChallengeTask(addSize(task), fights), portions, fights, onSearch);
}

/** The same, also with those who give the boss nothing but conditions with the switches that they have, however bad they look at first sight. */
export async function findBossTeamWithGivers(
  task: BossTask,
  portions: Portions,
  fights: FightRunner,
): Promise<OwnedPokemon[]> {
  const challenge: ChallengeTask = toChallengeTask(addSize(task), fights);
  const findOthers: ChallengeTask["findOthers"] = (chosen: RaidTeam) => findGiversBeside(chosen, challenge, portions);

  return search({ ...challenge, findOthers }, portions, fights);
}

/** The same as `findBossTeam`, but of the teams that win about as often the one that needs the least time at this speed of the game. */
export async function findFastBossTeam(
  task: BossTask,
  speed: number,
  portions: Portions,
  fights: FightRunner,
  onSearch?: () => void,
): Promise<OwnedPokemon[]> {
  const sizedTask: SizedBossTask = addSize(task);
  const refine: ChallengeTask["refine"] = (best: RaidTeam, raiders: RaidTeam) =>
    findFaster(best, raiders, sizedTask, speed, fights);

  return search({ ...toChallengeTask(sizedTask, fights), refine }, portions, fights, onSearch);
}

/** Goes on from a team that is as good as it can be, to the one that needs the least time of those that win about as often. */
export async function findFasterTeam(
  task: BossTask,
  team: readonly OwnedPokemon[],
  speed: number,
  portions: Portions,
  fights: FightRunner,
): Promise<OwnedPokemon[]> {
  const sizedTask: SizedBossTask = addSize(task);
  const raiders: RaidTeam = await chooseRaiders(toChallengeTask(sizedTask, fights), EFFORT, portions);
  const start: RaidTeam = team.map(
    (member: OwnedPokemon) => raiders.find(({ pokemon }: Raider) => pokemon === member) ?? toRaider(member, task.kind),
  );
  const fastest: RaidTeam = await findFaster(start, raiders, sizedTask, speed, fights);

  return toPokemon(sortByFirstSight(fastest, raiders));
}

/**
 * The same as `findBossTeam`, or as `findFastBossTeam` when a speed is given. Where it is worth it, one of the team only gives the boss conditions,
 * for which the player may have to switch attacks off.
 */
export async function findTeamWithSwitches(
  task: BossTask,
  { speed, success }: GiverChoice,
  portions: Portions,
  fights: FightRunner,
  onSearch?: () => void,
): Promise<OwnedPokemon[]> {
  const sizedTask: SizedBossTask = addSize(task);
  const refine: ChallengeTask["refine"] = async (best: RaidTeam, raiders: RaidTeam) => {
    const givers: RaidTeam = await listGivers(task, raiders, portions);
    const surest: RaidTeam = await new GiverSearch(raiders, givers, sizedTask, EFFORT, success, fights).find(best);

    return speed === undefined ? surest : findFaster(surest, raiders, sizedTask, speed, fights);
  };

  return search({ ...toChallengeTask(sizedTask, fights), refine }, portions, fights, onSearch);
}

/** All ways to let one of the raiders give nothing but conditions, and everyone who does nothing else anyway. */
async function listGivers(task: BossTask, raiders: RaidTeam, portions: Portions): Promise<RaidTeam> {
  const { pokemon, kind }: BossTask = task;
  const opponents: readonly Fighter[] = createBossFighters(task);
  const ofRaiders: OwnedPokemon[][] = await portions.map(toPokemon(raiders), (raider: OwnedPokemon) =>
    listStatusGivers(raider, opponents, kind),
  );

  return [
    ...ofRaiders.flat().map((giver: OwnedPokemon) => toRaider(giver, kind)),
    ...(await findGiversBeside(raiders, { pokemon, opponents, kind }, portions)),
  ];
}

/** Everyone in the team can also stay when they aren't among the raiders. */
function findFaster(
  team: RaidTeam,
  raiders: RaidTeam,
  task: SizedBossTask,
  speed: number,
  fights: FightRunner,
): Promise<RaidTeam> {
  const everyone: RaidTeam = [...new Set([...raiders, ...team])];

  return new FasterTeam(everyone, task, getPace(speed), fights).find(team);
}

function search(
  task: ChallengeTask,
  portions: Portions,
  fights: FightRunner,
  onSearch?: () => void,
): Promise<OwnedPokemon[]> {
  return findChallengeTeam(task, EFFORT, portions, () => {
    fights.prepare();
    onSearch?.();
  });
}

function toChallengeTask(task: SizedBossTask, fights: FightRunner): ChallengeTask {
  const opponents: [Fighter, ...Fighter[]] = createBossFighters(task);

  return {
    ...task,
    pokemon: leaveOutUnusedForms(task.pokemon, opponents[0], task.kind),
    opponents,
    createTries: () => Promise.resolve(BossTries.forSuccess(task, fights)),
  };
}
