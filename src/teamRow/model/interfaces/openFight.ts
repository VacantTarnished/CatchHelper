import type { FightRunner } from "../../../bossFights/model/interfaces/fightRunner";
import type { TeamEstimate } from "../../../estimates/model/types/teamEstimate";
import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../../../game/save/model/interfaces/fightSave";
import type { Portions } from "../../../pacing/portions";
import type { Settings } from "../../../settings/model/interfaces/settings";
import type { ImprovementAdvice } from "./improvementAdvice";

/** The fight that the game's popup for choosing a team is open for, as far as a team can be recommended for it. */
export interface OpenFight {
  /** The same whenever the popup is open for this fight again, and another one for any other fight or tier (`createFightId`). */
  id: string;
  /** How many Pokémon the recommended team has at most, if not the usual six. The row keeps their places free while the team is worked out. */
  places?: number;
  /** Whether those that friends lend have places of their own, so that none of them takes one from a recommended Pokémon. */
  lentHavePlaces?: boolean;
  /**
   * Works out the team from the player's save. It is asked once each time the popup is opened. Empty when there is nobody to send, or
   * when the fight turns out to be unknown: then there is no row. `onSearch` is called as soon as it is sure that there will be a team, which
   * can take seconds to find. The settings are those that count since the popup was opened. Fights against a boss
   * go to `fights`, here and in the two below, which may have them fought by others.
   */
  findTeam: (
    save: FightSave,
    portions: Portions,
    onSearch: () => void,
    settings: Settings,
    fights: FightRunner,
  ) => Promise<readonly OwnedPokemon[]>;
  /** Whether with this save the row shows the team and nothing else, as if the two below were missing. */
  showsTeamOnly?: (save: FightSave) => boolean;
  /** Works out how well the team that was found does. Missing where only the team is shown. */
  estimateTeam?: (
    save: FightSave,
    team: readonly OwnedPokemon[],
    portions: Portions,
    fights: FightRunner,
  ) => Promise<TeamEstimate>;
  /**
   * Finds out whom to level or rank up for this fight, after the team was found.
   * Missing where nobody is suggested, and then the row keeps no place for it.
   */
  findImprovements?: (
    save: FightSave,
    team: readonly OwnedPokemon[],
    portions: Portions,
    fights: FightRunner,
  ) => Promise<ImprovementAdvice>;
}
