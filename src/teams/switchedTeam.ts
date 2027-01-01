import { createBossFighters } from "../bossFights/bossFighters";
import type { FightRunner } from "../bossFights/model/interfaces/fightRunner";
import type { Fighter } from "../fights/model/interfaces/fighter";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import { getEntryAt } from "../lists/entryAt";
import type { Portions } from "../pacing/portions";
import { haveSameEffect } from "../switches/sameEffect";
import { switchAllOn } from "../switches/switchedMoves";
import { takeVersionsFrom } from "../switches/versions";
import { findBossTeamWithGivers, findFasterTeam, findTeamWithSwitches } from "./bossTeam";
import { RememberedFights } from "./logic/rememberedFights";
import { TeamSuccess } from "./logic/teamSuccess";
import type { BossTask } from "./model/interfaces/bossTask";

/** In all our trials one was enough. The second one is for a team that doesn't need all the switches after all. */
const MOST_LOOKS_AHEAD: number = 2;

/**
 * The best team against a boss when the player may switch attacks for it, or the fastest when the speed of the game is given. Each member has the
 * switches that it should fight with. Where it is the player's own object, nothing has to be switched. Empty when there is nobody to send.
 */
export function findSwitchedTeam(
  task: BossTask,
  speed: number | undefined,
  portions: Portions,
  fights: FightRunner,
  onSearch?: () => void,
): Promise<readonly OwnedPokemon[]> {
  return new SwitchedTeam(task, speed, portions, fights).find(onSearch);
}

/** The team "as it is now" needs no switches, the "wanted" one would be best with any. */
class SwitchedTeam {
  private readonly opponents: readonly Fighter[];
  private readonly fights: FightRunner;
  private readonly success: TeamSuccess;

  constructor(
    private readonly task: BossTask,
    private readonly speed: number | undefined,
    private readonly portions: Portions,
    fights: FightRunner,
  ) {
    this.opponents = createBossFighters(task);
    this.fights = new RememberedFights(fights);
    this.success = new TeamSuccess(task, this.fights);
  }

  /**
   * The first search knows nothing of the player's switches.
   * So it comes to the same team once the player has made those that it asks for, and never asks to undo one of them.
   */
  async find(onSearch?: () => void): Promise<readonly OwnedPokemon[]> {
    const wanted: OwnedPokemon[] = this.takeOwnWhereSame(await this.findWanted(onSearch));

    if (!this.hasChange(wanted)) {
      return wanted;
    }

    const asNow: readonly OwnedPokemon[] = await this.findAsNow(this.task.pokemon, wanted);

    if (!(await this.success.isWorthSwitching(wanted, asNow))) {
      return this.speed === undefined ? asNow : this.findFastestAsNow(asNow, wanted, this.speed);
    }

    // What is taken back wins about as often, but can take longer. So whoever wants the fastest team gets all of it.
    return this.speed === undefined ? this.lookAhead(wanted, await this.takeBackUnneeded(wanted, asNow)) : wanted;
  }

  private findWanted(onSearch?: () => void): Promise<OwnedPokemon[]> {
    return findTeamWithSwitches(
      { ...this.task, pokemon: this.task.pokemon.map(switchAllOn) },
      { speed: this.speed, success: this.success },
      this.portions,
      this.fights,
      onSearch,
    );
  }

  private takeOwnWhereSame(team: readonly OwnedPokemon[]): OwnedPokemon[] {
    const own: OwnedPokemon[] = this.takeOwn(team);

    return team.map((member: OwnedPokemon, place: number) => {
      const ownMember: OwnedPokemon = getEntryAt(own, place);

      return haveSameEffect(ownMember, member, this.opponents, this.task.kind) ? ownMember : member;
    });
  }

  private takeOwn(team: readonly OwnedPokemon[]): OwnedPokemon[] {
    return takeVersionsFrom(this.task.pokemon, team);
  }

  private hasChange(team: readonly OwnedPokemon[]): boolean {
    return this.listChanged(team).length > 0;
  }

  /** It is enough to compare the objects, because whoever needs no switches is always the player's own one (`takeOwnWhereSame`). */
  private listChanged(team: readonly OwnedPokemon[]): OwnedPokemon[] {
    const own: Set<OwnedPokemon> = new Set(this.takeOwn(team));

    return team.filter((member: OwnedPokemon) => !own.has(member));
  }

  /**
   * The best team among these Pokémon without switching anything. When the members of the wanted one do as well with the switches that they have,
   * nobody else can be clearly better, because the search for the wanted one has looked at everyone with all attacks on.
   */
  private async findAsNow(
    pokemon: readonly OwnedPokemon[],
    wanted: readonly OwnedPokemon[],
  ): Promise<readonly OwnedPokemon[]> {
    const unchanged: OwnedPokemon[] = takeVersionsFrom(pokemon, wanted);

    if (await this.success.isAboutAsGood(unchanged, wanted)) {
      return unchanged;
    }

    return this.success.chooseBetter(
      unchanged,
      await findBossTeamWithGivers({ ...this.task, pokemon }, this.portions, this.fights),
    );
  }

  /** The fastest team can win a little less often. Where switching would be worth it only for that reason, the surest one stays. */
  private async findFastestAsNow(
    surest: readonly OwnedPokemon[],
    wanted: readonly OwnedPokemon[],
    speed: number,
  ): Promise<readonly OwnedPokemon[]> {
    const fastest: OwnedPokemon[] = await findFasterTeam(this.task, surest, speed, this.portions, this.fights);

    return (await this.success.isWorthSwitching(wanted, fastest)) ? surest : fastest;
  }

  /**
   * Takes back one change after the other, as long as the team does about as well as the wanted one. It always stays so much better than the one as
   * it is now that the rest is worth the clicks.
   */
  private async takeBackUnneeded(
    wanted: readonly OwnedPokemon[],
    asNow: readonly OwnedPokemon[],
  ): Promise<readonly OwnedPokemon[]> {
    let team: readonly OwnedPokemon[] = wanted;

    // Without the last one it would be a team as it is now.
    while (this.listChanged(team).length > 1) {
      const simpler: readonly OwnedPokemon[] = await this.success.findPromising(this.listWithOneChangeLess(team));
      const good: boolean =
        !(await this.success.isWorthSwitching(wanted, simpler)) &&
        (await this.success.isWorthSwitching(simpler, asNow));

      if (!good) {
        return team;
      }

      team = simpler;
    }

    return team;
  }

  private listWithOneChangeLess(team: readonly OwnedPokemon[]): OwnedPokemon[][] {
    return this.listChanged(team).map((changed: OwnedPokemon) => {
      const others: OwnedPokemon[] = team.filter((member: OwnedPokemon) => member !== changed);

      // Everyone else stays as they are, and the changed one is the player's own again.
      return takeVersionsFrom([...others, ...this.takeOwn([changed])], team);
    });
  }

  /**
   * Once the player has switched what the team needs, the popup looks for a better one among the Pokémon of that time, because something was taken
   * back. So that one is shown from the start, or another team would come then.
   */
  private async lookAhead(
    wanted: readonly OwnedPokemon[],
    needed: readonly OwnedPokemon[],
  ): Promise<readonly OwnedPokemon[]> {
    let team: readonly OwnedPokemon[] = needed;

    for (let look: number = 0; look < MOST_LOOKS_AHEAD && team !== wanted; look++) {
      const changed: OwnedPokemon[] = this.listChanged(team);
      const pokemon: OwnedPokemon[] = takeVersionsFrom(changed, this.task.pokemon);
      const next: readonly OwnedPokemon[] = await this.findAsNow(pokemon, wanted);

      if (changed.every((member: OwnedPokemon) => next.includes(member))) {
        return next;
      }

      // With fewer changes the save is another one then, so it is looked at again.
      team = next;
    }

    return team;
  }
}
