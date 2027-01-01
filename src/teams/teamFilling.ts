import type { TeamMember } from "./model/interfaces/teamMember";
import type { TeamRules } from "./model/interfaces/teamRules";
import { canBeTogether } from "./teamRules";

/** Takes one after the other who may stand with those before, until there are enough. */
export function fillTeam<Member extends TeamMember>(
  wanted: readonly Member[],
  most: number,
  rules?: TeamRules,
): Member[] {
  const team: Member[] = [];

  for (const newcomer of wanted) {
    if (team.length === most) {
      break;
    }

    if (mayJoin(newcomer, team, rules)) {
      team.push(newcomer);
    }
  }

  return team;
}

/** Nobody may join a team that they are in already, because they are in the same group as themselves. */
export function mayJoin(newcomer: TeamMember, team: readonly TeamMember[], rules?: TeamRules): boolean {
  return team.every((member: TeamMember) => canBeTogether(member, newcomer, rules));
}
