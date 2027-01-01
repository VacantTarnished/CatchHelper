import { createBossFighters } from "../bossFights/bossFighters";
import type { FightRunner } from "../bossFights/model/interfaces/fightRunner";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { Portions } from "../pacing/portions";
import { BossTries } from "./logic/bossTries";
import type { Raider } from "./logic/model/interfaces/raider";
import type { RaidTeam } from "./logic/model/types/raidTeam";
import type { SizedBossTask } from "./logic/model/types/sizedBossTask";
import { chooseRaiders, toRaider, USUAL_FIRST_CHOICE } from "./logic/raiders";
import { addSize } from "./logic/taskSize";
import type { BossTask } from "./model/interfaces/bossTask";
import type { NewcomerGroup } from "./model/interfaces/newcomerGroup";
import type { NewcomerStart } from "./model/interfaces/newcomerStart";
import type { TeamTries } from "./model/interfaces/teamTries";
import { NewcomerSearch } from "./newcomerSearch";

/**
 * Finds out who of those that the player could have would help a team most against a boss, and with whom beside them. It can be asked again and
 * again, each time with one of them more in the player's hands, and keeps its first look at all of them.
 *
 * How well the teams do isn't told, because that is too good for those that did best in the search (`src/estimates/`).
 */
export class Newcomers {
  /** The uids of those who are no newcomers any more. */
  private readonly broughtIn: Set<string> = new Set();

  private constructor(
    private readonly task: SizedBossTask,
    /** Those of the player's who can stand beside a newcomer. */
    private partners: RaidTeam,
    private readonly portions: Portions,
    private readonly fights: FightRunner,
  ) {}

  static async create(fight: BossTask, portions: Portions, fights: FightRunner): Promise<Newcomers> {
    const task: SizedBossTask = addSize(fight);

    return new Newcomers(task, await choosePromising(task, fight.pokemon, portions), portions, fights);
  }

  /** One who is also among the Pokémon of the fight always stands in the place of that one. */
  async createGroup(pokemon: readonly OwnedPokemon[]): Promise<NewcomerGroup> {
    const promising: RaidTeam = await choosePromising(this.task, pokemon, this.portions);
    const known: Map<OwnedPokemon, Raider> = new Map(promising.map((raider: Raider) => [raider.pokemon, raider]));

    // The same object for the same one, because a search knows by it what somebody has tried already.
    return {
      everyone: pokemon.map((entry: OwnedPokemon) => known.get(entry) ?? toRaider(entry, this.task.kind)),
      promising,
    };
  }

  /** From now on the player has this one instead of the one with the same uid. */
  bringIn(pokemon: OwnedPokemon): void {
    const others: RaidTeam = this.partners.filter((partner: Raider) => partner.pokemon.uid !== pokemon.uid);
    this.partners = [toRaider(pokemon, this.task.kind), ...others];
    this.broughtIn.add(pokemon.uid);
  }

  /** For all looks from this start on. */
  createSearch({ team, kept, pace }: NewcomerStart): NewcomerSearch {
    const tries: TeamTries =
      pace === undefined
        ? BossTries.forSuccess(this.task, this.fights)
        : BossTries.forSpeed(this.task, pace, this.fights);
    const members: RaidTeam = team.map((pokemon: OwnedPokemon) => toRaider(pokemon, this.task.kind));
    const keptMembers: RaidTeam = members.filter(({ pokemon }: Raider) => kept.includes(pokemon));

    return new NewcomerSearch(
      this.task,
      { team: members, kept: keptMembers, partners: this.partners, broughtIn: this.broughtIn },
      tries,
      this.portions,
    );
  }
}

/** The best at first sight first. */
function choosePromising(task: SizedBossTask, pokemon: readonly OwnedPokemon[], portions: Portions): Promise<RaidTeam> {
  return chooseRaiders({ pokemon, kind: task.kind, opponents: createBossFighters(task) }, USUAL_FIRST_CHOICE, portions);
}
