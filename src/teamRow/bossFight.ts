import type { FightRunner } from "../bossFights/model/interfaces/fightRunner";
import type { WinEstimate } from "../estimates/model/interfaces/winEstimate";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../game/save/model/interfaces/fightSave";
import type { Improvement } from "../improvements/model/interfaces/improvement";
import { logOnce } from "../logging/logOnce";
import type { Portions } from "../pacing/portions";
import type { Settings } from "../settings/model/interfaces/settings";
import { takeVersionsFrom } from "../switches/versions";
import type { BossTask } from "../teams/model/interfaces/bossTask";
import type { TeamFinder } from "../teams/model/types/teamFinder";
import type { BossFight } from "./model/interfaces/bossFight";
import type { ImprovementAdvice } from "./model/interfaces/improvementAdvice";
import type { OpenFight } from "./model/interfaces/openFight";
import type { TierTeam } from "./model/interfaces/tierTeam";

/**
 * A fight of the player's own team against one boss: the best team for it, how often and how fast that one wins, and whom to improve for it.
 */
export function openBossFight(fight: BossFight): OpenFight {
  return new OpenBossFight(fight);
}

class OpenBossFight implements OpenFight {
  readonly id: string;
  /** The best team for the highest tier, as long as the player still works toward that one. Known once the team was found. */
  private teamForHighest?: readonly OwnedPokemon[];

  constructor(private readonly fight: BossFight) {
    this.id = fight.id;
  }

  showsTeamOnly(save: FightSave): boolean {
    return this.fight.isStrengthKnown?.(save) === false;
  }

  async findTeam(
    save: FightSave,
    portions: Portions,
    onSearch: () => void,
    settings: Settings,
    fights: FightRunner,
  ): Promise<readonly OwnedPokemon[]> {
    const task: BossTask | undefined = await this.fight.loadTask(save);

    if (task === undefined) {
      logOnce(this.fight.unknownFight);

      return [];
    }

    const speed: number | undefined = this.fight.speedCounts === true && settings.fastestTeam ? save.speed : undefined;
    const finder: TeamFinder = await this.loadFinder(save, speed, portions, fights);
    const highestTier: BossTask | undefined = await this.fight.highestTier?.loadTask(save);

    if (highestTier !== undefined) {
      const { findTierTeam }: typeof import("./tierTeam") = await import("./tierTeam");
      const { team, teamForHighest }: TierTeam = await findTierTeam(
        task,
        highestTier,
        finder,
        save.speed,
        fights,
        onSearch,
      );
      this.teamForHighest = teamForHighest;

      return team;
    }

    return finder(task, onSearch);
  }

  /** Nobody switches attacks for a boss whose strength isn't known, because then nobody knows whether that is worth it. */
  private async loadFinder(
    save: FightSave,
    speed: number | undefined,
    portions: Portions,
    fights: FightRunner,
  ): Promise<TeamFinder> {
    if (!this.showsTeamOnly(save)) {
      const { findSwitchedTeam }: typeof import("../teams/switchedTeam") = await import("../teams/switchedTeam");

      return (task: BossTask, onSearch?: () => void) => findSwitchedTeam(task, speed, portions, fights, onSearch);
    }

    const { findBossTeam, findFastBossTeam }: typeof import("../teams/bossTeam") = await import("../teams/bossTeam");

    return (task: BossTask, onSearch?: () => void) =>
      speed === undefined
        ? findBossTeam(task, portions, fights, onSearch)
        : findFastBossTeam(task, speed, portions, fights, onSearch);
  }

  async estimateTeam(
    save: FightSave,
    team: readonly OwnedPokemon[],
    _: Portions,
    fights: FightRunner,
  ): Promise<WinEstimate> {
    const task: BossTask = await this.loadKnownTask(save);
    const { estimateBossFight }: typeof import("../estimates/bossEstimate") = await import("../estimates/bossEstimate");

    return estimateBossFight(task, team, save.speed, fights);
  }

  private async loadKnownTask(save: FightSave): Promise<BossTask> {
    const task: BossTask | undefined = await this.fight.loadTask(save);

    if (task === undefined) {
      throw new Error(this.fight.unknownFight);
    }

    return task;
  }

  async findImprovements(
    save: FightSave,
    team: readonly OwnedPokemon[],
    portions: Portions,
    fights: FightRunner,
  ): Promise<ImprovementAdvice> {
    const { findImprovements }: typeof import("../improvements/improvements") =
      await import("../improvements/improvements");
    const highestTier: BossTask | undefined = await this.fight.highestTier?.loadTask(save);

    if (highestTier !== undefined && this.teamForHighest !== undefined) {
      const improvements: Improvement[] = await findImprovements(
        takeSwitchesOf(this.teamForHighest, highestTier),
        this.teamForHighest,
        save.speed,
        portions,
        fights,
      );

      // Without anybody who helps there, the open tier is what the player can work on.
      if (improvements.length > 0) {
        return { improvements, tier: this.fight.highestTier?.tier };
      }
    }

    const task: BossTask = await this.loadKnownTask(save);

    return { improvements: await findImprovements(takeSwitchesOf(team, task), team, save.speed, portions, fights) };
  }
}

/** The fight with the members of the team as they are recommended, so that whoever is improved keeps the switches. */
function takeSwitchesOf(team: readonly OwnedPokemon[], task: BossTask): BossTask {
  return { ...task, pokemon: takeVersionsFrom(team, task.pokemon) };
}
