import { getFreePokemon } from "../../availability/freePokemon";
import type { FightRunner } from "../../bossFights/model/interfaces/fightRunner";
import { createOpponent } from "../../fights/fighters";
import type { FightKind } from "../../fights/model/interfaces/fightKind";
import type { Opponent } from "../../fights/model/interfaces/opponent";
import { SHINY_RAID_RULES } from "../../game/data/bosses/shinyRaids";
import { RULES, SPECIES } from "../../game/data/gameData";
import type { Species } from "../../game/data/model/interfaces/species";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../../game/save/model/interfaces/fightSave";
import { findImprovements } from "../../improvements/improvements";
import type { Improvement } from "../../improvements/model/interfaces/improvement";
import { logOnce } from "../../logging/logOnce";
import type { Portions } from "../../pacing/portions";
import { findBossTeam, findFastBossTeam } from "../../teams/bossTeam";
import type { BossTask } from "../../teams/model/interfaces/bossTask";
import type { TeamRules } from "../../teams/model/interfaces/teamRules";
import type { ShinyRaidChoice } from "../model/interfaces/shinyRaidChoice";
import { chooseHelpers } from "./helpers";
import { createRaidKind } from "./raidBoss";

/** One alone can go too, and does so when a second one would only make the boss stronger. */
const FEWEST_MEMBERS: number = 1;
const MOST_MEMBERS: number = 2;
/** At most one of the player's own is a legendary. Two of the same species may go, such as a shiny one and a plain one. */
const RAID_RULES: TeamRules = { onePerSpecies: false, oneLegendary: true };

/** The best one or two for a shiny raid, and the fastest of those that are about equally good when `fastest` is wanted. Empty when there is nobody to send, or when the game's data doesn't know this fight. */
export async function findShinyRaidTeam(
  choice: ShinyRaidChoice,
  save: FightSave,
  fastest: boolean,
  portions: Portions,
  fights: FightRunner,
  onSearch?: () => void,
): Promise<OwnedPokemon[]> {
  const task: BossTask | undefined = await createShinyRaidTask(choice, save, portions);

  if (task === undefined) {
    logOnce(
      `The game's data doesn't know the shiny raid of the region "${choice.region}" (Pokémon ${choice.bossId}, ` +
        `weather "${choice.weather ?? "none"}"), so there is no team for it.`,
    );

    return [];
  }

  return fastest
    ? findFastBossTeam(task, save.speed, portions, fights, onSearch)
    : findBossTeam(task, portions, fights, onSearch);
}

/** Which of the player's own would help most in that raid with a higher level or rank. */
export async function findShinyRaidImprovements(
  choice: ShinyRaidChoice,
  save: FightSave,
  team: readonly OwnedPokemon[],
  portions: Portions,
  fights: FightRunner,
): Promise<Improvement[]> {
  const task: BossTask | undefined = await createShinyRaidTask(choice, save, portions);

  return task === undefined ? [] : findImprovements(task, team, save.speed, portions, fights);
}

export async function createShinyRaidTask(
  { region, bossId, weather }: ShinyRaidChoice,
  save: FightSave,
  portions: Portions,
): Promise<BossTask | undefined> {
  const { statFactor, helpers }: typeof SHINY_RAID_RULES = SHINY_RAID_RULES;
  const species: Species | undefined = SPECIES.get(bossId);
  const helperIds: readonly number[] | undefined = helpers.pokemonByRegion[region];
  const kind: FightKind | undefined = species && createRaidKind(species, weather);

  if (kind === undefined || helperIds === undefined) {
    return undefined;
  }

  const boss: Opponent = { id: bossId, level: RULES.maxLevel, statFactor };

  return {
    kind,
    boss,
    // Raids are in no region: also while two regions are linked, everyone may go to all of them.
    pokemon: getFreePokemon(save),
    rules: RAID_RULES,
    fewest: FEWEST_MEMBERS,
    most: MOST_MEMBERS,
    companions: await chooseHelpers(createOpponent(boss, kind), kind, helperIds, portions),
  };
}
