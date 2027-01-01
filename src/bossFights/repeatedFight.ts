import { Fight } from "../fights/fight";
import { createTeamMember } from "../fights/fighters";
import type { Fighter } from "../fights/model/interfaces/fighter";
import type { FightKind } from "../fights/model/interfaces/fightKind";
import type { OwnPokemon } from "../fights/model/interfaces/ownPokemon";
import { createBossFighters } from "./bossFighters";
import { MOST_FIGHTS_PER_SEED } from "./fightsPerSeed";
import type { BossSetup } from "./model/interfaces/bossSetup";
import type { FightOutcome } from "./model/interfaces/fightOutcome";

/** The fight against one boss, for one team after the other and as often as needed. */
export class RepeatedFight {
  private readonly fight: Fight;
  private readonly kind: FightKind;
  private readonly forms: readonly Fighter[];
  private readonly companions: readonly Fighter[];
  /** Always the same one for the same Pokémon, because the fight knows by it what was worked out already. */
  private readonly members: WeakMap<OwnPokemon, Fighter> = new WeakMap();

  constructor(setup: BossSetup) {
    const { kind, companions = [] }: BossSetup = setup;

    this.fight = new Fight(kind);
    this.kind = kind;
    this.forms = createBossFighters(setup);
    this.companions = companions;
  }

  bringTeam(team: readonly OwnPokemon[]): void {
    this.fight.bringTeam([...team.map((pokemon: OwnPokemon) => this.getMember(pokemon)), ...this.companions]);
  }

  private getMember(pokemon: OwnPokemon): Fighter {
    const member: Fighter = this.members.get(pokemon) ?? createTeamMember(pokemon, this.kind);
    this.members.set(pokemon, member);

    return member;
  }

  /** Everyone is at full health at the start. The luck only depends on the seed and the place. */
  fightOnce(seed: number, place: number): FightOutcome {
    this.fight.startLuck(seed * MOST_FIGHTS_PER_SEED + place);
    this.fight.startAnew();
    const won: boolean = this.fight.fightAgainst(this.forms);

    return {
      won,
      teamHealth: this.fight.calculateTeamHealth(),
      bossHealth: this.fight.calculateOpponentHealth(),
      time: this.fight.time,
    };
  }
}
