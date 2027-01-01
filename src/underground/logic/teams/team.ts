import { KEPT_APART, RULES } from "../../../game/data/gameData";
import type { Species } from "../../../game/data/model/interfaces/species";
import { getEntryAt } from "../../../lists/entryAt";
import { canBeTogether } from "../../../teams/teamRules";
import { sortByUid } from "../../../teams/uidOrder";
import type { EntryWithWins } from "./model/interfaces/entryWithWins";
import type { Finalist } from "./model/interfaces/finalist";

/** The team of one slot while it is put together. */
export class Team {
  members: Finalist[] = [];
  /** The logarithm of what the opponents cost the team. The sum of it is what the choice makes as small as it can. */
  logCost: number = 0;

  constructor(
    /** The place of its slot among those that wait for a team. */
    readonly slotIndex: number,
    private readonly weights: Float64Array,
  ) {}

  isFull(): boolean {
    return this.members.length === RULES.teamSize;
  }

  accepts(newcomer: Finalist, leaving?: Finalist): boolean {
    return this.members.every((member: Finalist) => member === leaving || canBeTogether(member, newcomer));
  }

  /** What the members but the one that leaves can do together. */
  addUpWinsWithout(leaving?: Finalist): Float64Array {
    const sum: Float64Array = new Float64Array(this.weights.length);

    for (const member of this.members.filter((candidate: Finalist) => candidate !== leaving)) {
      const wins: Float64Array = this.getWins(member);

      for (let opponent: number = 0; opponent < sum.length; opponent++) {
        sum[opponent] = (sum[opponent] ?? 0) + (wins[opponent] ?? 0);
      }
    }

    return sum;
  }

  calculateLogCostWith(others: Float64Array, newcomer: Finalist): number {
    return Math.log(calculateCost(others, this.getWins(newcomer), this.weights));
  }

  add(newcomer: Finalist): void {
    this.logCost = this.calculateLogCostWith(this.addUpWinsWithout(), newcomer);
    this.members.push(newcomer);
  }

  replace(leaving: Finalist, newcomer: Finalist): void {
    this.logCost = this.calculateLogCostWith(this.addUpWinsWithout(leaving), newcomer);
    this.members = this.members.map((member: Finalist) => (member === leaving ? newcomer : member));
  }

  getStrongestFirst(): Finalist[] {
    const members: EntryWithWins<Finalist>[] = sortByUid(this.members).map((member: Finalist) => ({
      entry: member,
      wins: this.getWins(member),
    }));

    return sortBestAloneFirst(members, this.weights);
  }

  private getWins(member: Finalist): Float64Array {
    return getEntryAt(member.wins, this.slotIndex);
  }
}

/** By how each does alone in the slot, which is also the order in which a team is shown. The equally strong stay as they were. */
export function sortBestAloneFirst<Entry>(entries: readonly EntryWithWins<Entry>[], weights: Float64Array): Entry[] {
  const nobody: Float64Array = new Float64Array(weights.length);

  return entries
    .map(({ entry, wins }: EntryWithWins<Entry>): [Entry, number] => [entry, calculateCost(nobody, wins, weights)])
    .sort(([, oneCost]: [Entry, number], [, otherCost]: [Entry, number]) => oneCost - otherCost)
    .map(([entry]: [Entry, number]) => entry);
}

/**
 * Two of the same kind are allowed into the same teams, so the rules never need more of one kind than there are teams. A
 * group has several kinds when some of its members are kept apart from others, as those of Kyurem are.
 */
export function getKindInTeams({ pokemon, group }: Pick<Finalist, "pokemon" | "group">): string {
  const { id }: Species = pokemon.species;

  return KEPT_APART.has(id) ? `${group} ${id}` : group;
}

/**
 * What the fights in a slot cost a team, to compare it with other teams there: lower is better. The game always sends
 * the one who does best against an opponent, so the wins of all three against it are added up. An opponent that
 * nobody does well against costs more than many easy ones save, which is why three that cover each other's weaknesses come
 * before three stronger ones that share one.
 */
export function calculateCost(others: Float64Array, added: Float64Array, weights: Float64Array): number {
  let sum: number = 0;

  for (let opponent: number = 0; opponent < weights.length; opponent++) {
    sum += (weights[opponent] ?? 0) / ((others[opponent] ?? 0) + (added[opponent] ?? 0));
  }

  return sum;
}
