import { getFreePokemon } from "../../availability/freePokemon";
import { mayFightOutside } from "../../availability/linkedRegions";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../../game/save/model/interfaces/fightSave";
import { logOnce } from "../../logging/logOnce";
import type { Portions } from "../../pacing/portions";
import type { DayChoice } from "../model/interfaces/dayChoice";
import { createAttacker } from "./attackers/attacker";
import type { Attacker } from "./attackers/model/interfaces/attacker";
import { createDayBoss, describeUnknownBoss } from "./boss/dayBoss";
import type { DayBoss } from "./boss/model/interfaces/dayBoss";
import { chooseTeam } from "./team/teamChoice";

/** The best team against the Pokéblock Boss of the day. Empty when there is nobody to send, or when the game's data doesn't know the boss. */
export async function findDayTeam(
  choice: DayChoice,
  save: FightSave,
  portions: Portions,
  onSearch?: () => void,
): Promise<OwnedPokemon[]> {
  const boss: DayBoss | undefined = createDayBoss(choice);

  if (boss === undefined) {
    logOnce(describeUnknownBoss(choice));

    return [];
  }

  const allowed: OwnedPokemon[] = listAllowed(save);

  if (allowed.length === 0) {
    return [];
  }

  onSearch?.();
  const attackers: Attacker[] = await portions.map(allowed, (pokemon: OwnedPokemon) => createAttacker(pokemon, boss));
  const team: Attacker[] = await chooseTeam(attackers, boss, portions);

  return team.map(({ pokemon }: Attacker) => pokemon);
}

/** The game has the rule about linked regions for this boss too, although it is in no region. */
function listAllowed(save: FightSave): OwnedPokemon[] {
  return getFreePokemon(save).filter(({ homeRegion }: OwnedPokemon) => mayFightOutside(homeRegion, save.linkedRegion));
}
